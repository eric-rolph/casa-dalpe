import * as T from 'three'
import {ground} from '../site.js'
import {finishes,part} from './winterWare.js'
import {cast} from './waterLineMetal.js'

const {PI,sin,cos,abs,pow}=Math
const above=([x,z])=>[x,ground(x,z),z]
const V=(...p)=>new T.Vector3(...p)
const approach=(a,b,k)=>abs(b-a)<.0006?b:a+(b-a)*k
const edge=(a,n)=>Math.sign(a)*pow(abs(a),n)
const centre=[0,0,0]

function waterSheet(t){
 const g=new T.CircleGeometry(1,36).rotateX(-PI/2)
 const v=g.attributes.position
 // A planed trough and the rolled iron bath have squarer corners.
 const exponent=t.style==='trunk'?.24:t.style==='tub'?.625:1
 for(let i=1;i<v.count;i++){
  const a=2*PI*(i-1)/(v.count-2)
  v.setXYZ(i,edge(cos(a),exponent)*t.pool[3],0,-edge(sin(a),exponent)*t.pool[4])
 }
 return g
}
function runoff(layout){
 const [x,z]=layout.ditch,[u,v]=layout.corner,[,b]=layout.toe
 const y=ground(x,z),positions=[],tri=[]
 for(const [a,c,d,f] of [[x+1.39,z,u,v],[u,v,u,b]]){
  const dx=d-a,dz=f-c,len=Math.hypot(dx,dz),n=Math.ceil(len/.094)
  for(let i=0;i<=n;i++){
   const p=a+dx*i/n,q=c+dz*i/n,m=positions.length/3
   for(const s of [-1,1]){
    const r=(.057+.006*sin(i*1.19+s*.36))*s
    positions.push(p-x+dz/len*r,ground(p,q)-y+.035+.002*cos(i*2.3),q-z-dx/len*r)
   }
   if(i)tri.push(m-2,m-1,m,m,m-1,m+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(tri);g.computeVertexNormals()
 return g
}

// All mounted solids are rigid. Register these with the same filing path
// as the house. Flow, ice, hoses and painted details have no extra bodies.
export function waterWare(game){
 const {hands}=game,skins=finishes(game)
 const water=new T.MeshStandardMaterial({color:0x75acb4,roughness:.16,metalness:.17,transparent:true,
  opacity:.71,depthWrite:false,side:T.DoubleSide,emissive:0x102123,emissiveIntensity:.28})
 const snow=new T.MeshStandardMaterial({color:0xe3ecec,roughness:.81})
 game.dress?.(water);game.dress?.(snow)
 function group(parent,label,at=centre,yaw=0){
  const g=new T.Group()
  g.position.fromArray(at);g.rotation.order='YXZ';g.rotation.y=yaw
  g.name='wl.'+label;g.userData.solid=false;parent.add(g)
  return g
 }
 function make(g,name,n,draw,wet=true,at=centre,surface){
  const m=part(name,n,draw)
  m.material=skins.choose(m.material,wet)
  m.name='wl.'+name;m.position.fromArray(at);g.add(m)
  if(surface){
   Object.assign(m.userData,{solid:true,surface})
   if(hands.ready){m.updateWorldMatrix(true,false);hands.refile?.(m)}
  }
  return m
 }
 function effect(parent,label,g,at,mat=water){
  const m=new T.Mesh(g,mat)
  m.position.fromArray(at);m.name='wl.'+label;m.userData.solid=false
  m.visible=false;m.receiveShadow=true;parent.add(m)
  return m
 }
 function retire(root){
  root.removeFromParent()
  root.traverse(m=>{
   if(m.userData.solid&&hands.ready)hands.refile?.(m)
   m.geometry?.dispose()
  })
 }
 // A moving target uses its actual world transform. The body belongs to
 // the hands. It can arrive later, after the physical world is ready.
 function pose(t,axis,value,k){
  const g=t.root,p=axis==='lift'?g.position:g.rotation,a=axis==='lift'?'y':axis
  const next=approach(p[a],value,k)
  if(p[a]===next)return
  p[a]=next
  if(t.body){
   g.updateWorldMatrix(true,false)
   if(axis==='lift')t.body.setTranslation(g.getWorldPosition(point),true)
   else t.body.setRotation(g.getWorldQuaternion(turn),true)
   hands.physics?.touch?.()
  }
  if(next===value&&k!==1)game.shadow?.ask(g.getWorldPosition(point).toArray(),.45)
 }
 const point=V(),turn=new T.Quaternion()
 function stock(at){
  const root=group(game.scene,'rack',above(at))
  make(root,'yoke',51,cast.reel,true,centre,'wood')
  const spool=make(root,'winding',55,cast.coil,true,[0,.384,.059])
  return {root,spool}
 }
 function carry(at){
  const root=group(game.scene,'coil',at)
  make(root,'brass tail',55,cast.coil)
  return root
 }
 function original(at,connected){
  const root=group(game.scene,'shoe',above(at))
  make(root,'old union',13,k=>cast.old(k,connected))
  const pin=group(root,'pin',[-.171,.307,.084])
  make(pin,'keeper',97,cast.pull)
  return {root,pin}
 }
 function drain(layout){
  const root=group(game.scene,'cut',above(layout.ditch))
  make(root,'schist',79,k=>cast.ditch(k,layout))
  const gate=group(root,'gate',[0,.117,0])
  make(gate,'oak stop',73,cast.slide)
  const run=effect(root,'runoff',runoff(layout),centre)
  const puddle=effect(root,'sluice',new T.CircleGeometry(.134,17).rotateX(-PI/2),[.147,.066,0])
  puddle.scale.z=.54
  return {root,gate,water(wet,open){
   puddle.visible=wet>0&&!open
   run.visible=wet>0&&open;run.position.y=.014*wet
  }}
 }
 function line(paths){
  if(!paths.length)return null
  const m=make(game.scene,'lead',11,k=>cast.pipeRun(k,paths))
  m.castShadow=false
  return m
 }

 function jet(root,t){
  const [x,y,z]=t.lip,[u,h,v]=t.pool
  const surface=effect(root,t.key+'.pool',waterSheet(t),[u,h,v])
  const g=new T.CylinderGeometry(.011,.0055,1,7,10,true).translate(0,-.5,0)
  const flow=effect(root,t.key+'.flow',g,t.lip)
  const p=g.attributes.position,still=p.array.slice()
  p.setUsage(T.DynamicDrawUsage)
  const ring=effect(root,t.key+'.ripples',new T.RingGeometry(.77,1,19).rotateX(-PI/2),[x,h+.003,z])
  ring.renderOrder=1
  const ice=t.outside?make(root,t.key+'.ice',37,k=>{
   for(let i=-2;i<=2;i++){
    const height=k.rnd(.056,.138)
    k.put('cream',new T.ConeGeometry(k.rnd(.006,.012),height,6),
     {at:[.012*i,-height*.48,.008*abs(i)],rot:[PI,.37*i,i*.029]})
   }
  },false,[x,y-.004,z-.027]):null
  if(ice){ice.material=snow;ice.visible=false;ice.castShadow=false}
  return (time,running,stored,depth,bucketTop)=>{
   if(ice){
    ice.visible=depth>0
    ice.scale.y=depth*(running?.57:1.04)
   }
   surface.visible=running||stored
   surface.position.y=h-(running?0:.044)
   flow.visible=ring.visible=running
   if(!running)return
   const target=bucketTop??h
   if(bucketTop!=null)surface.visible=false
   flow.scale.y=y-target
   const eye=game.camera?.position
   if(eye&&(eye.x-t.base[0])**2+(eye.z-t.base[2])**2>16**2){ring.visible=false;return}
   for(let i=0;i<p.count;i++){
    const j=i*3,t=-still[j+1],a=t*12-time*13
    p.setXYZ(i,still[j]*(1+.13*sin(a))+.002*t*cos(a),-t,still[j+2]+.002*t*sin(a))
   }
   p.needsUpdate=true
   ring.position.y=target+.0027
   ring.scale.setScalar(.018+.031*((time*2.15)%1))
  }
 }

 function fitting(t){
  const g=group(game.scene,t.key,t.base,t.yaw),wet=t.outside
  const surface=t.installed?(t.style==='tap'?'slate':t.style==='inside'?'tin':'wood'):null
  make(g,t.key+' frame',83+t.key.length,k=>cast.vessel(k,t),wet,centre,surface)
  const joint=group(g,t.key+'.join',t.joint)
  make(joint,t.key+'.clutch',90,k=>cast.collar(k,t.installed),wet)
  const outlet={root:g,joint}
  if(t.installed){
   const [x,z]=t.post,[,y]=t.lip
   const handle=group(g,t.key+'.valve',[x,y+.19,z])
   make(handle,t.key+'.wheel',23,cast.spindle,wet)
   const mouth=group(g,t.key+'.draw',t.lip)
   make(mouth,t.key+'.lip',39,k=>k.ring('tin',.024,.0035,{at:[0,-.003,0],n:5,steps:16}),wet)
   if(t.kind==='barrel'){
    outlet.bung=group(g,t.key+'.bung',[0,.25,.283])
    make(outlet.bung,'bung lever',38,cast.bung,wet)
   }
   Object.assign(outlet,{handle,mouth,flow:jet(g,t)})
  }
  return outlet
 }
 return {stock,carry,original,drain,line,fitting,pose,retire,rain:skins.rain,
  dispose(){water.dispose();snow.dispose();skins.dispose()}}
}
