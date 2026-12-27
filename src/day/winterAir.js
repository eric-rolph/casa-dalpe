import * as T from 'three'
import {ground} from '../site.js'
import {along,hose,length} from '../places.js'

// Firelight uses the room-aware lamp pool. Smoke, steam and the fire itself
// use the motion of the hands as their phase, with no clock of their own.
const {sin,cos,PI,min,max,abs}=Math,TAU=PI*2
const V=(...a)=>new T.Vector3(...a)
const ease=(a,b,k)=>a+(b-a)*k

export function flame(){
 const g=new T.BufferGeometry(),vertices=[],colors=[],ix=[],rows=6,n=7
 for(let i=0;i<7;i++)for(let j=0;j<=rows;j++)for(let k=0;k<n;k++){
  const t=j/rows,a=1.1+.3*cos(i*4)
  vertices.push(0,0,0);colors.push(a*(1.7-t),a*(.62-.59*t),a*.057*(1-t))
  if(!j)continue
  const b=vertices.length/3-1,c=b+(k===n-1?1-n:1)
  ix.push(b-n,c-n,b,c-n,c,b)
 }
 const p=new T.Float32BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage)
 g.setIndex(ix);g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.boundingSphere=new T.Sphere(V(0,.094,0),.33)
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 return {m,draw(time,heat){
  m.visible=heat>.01;if(!m.visible)return
  m.material.opacity=.36+.46*heat
  for(let i=0,b=0;i<7;i++){
   const a=time*(6+i*.31)+i*13.5,h=.011+(.088+.063*abs(sin(i*2))+.024*sin(a))*heat
   for(let j=0;j<=rows;j++){
    const t=j/rows,r=.039*(1-t)**.73*(.83+.14*sin(a-t*6))
    const x=(i-3)*.046+.017*sin(3*t+a)*t*t,z=sin(i*4)*.046+t*t*.016*cos(a*1.3)
    for(let k=0;k<n;k++,b++)p.setXYZ(b,x+r*sin(TAU*k/n),t*h,z+r*cos(TAU*k/n))
   }
  }
  p.needsUpdate=true
 }}
}

// Fine, uneven edges against the sky. One small alpha map for every plume.
export function vapour(){
 const n=48,bytes=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
  const x=2*(i%n+.5)/n-1,y=2*(Math.floor(i/n)+.5)/n-1
  const a=max(0,1-x*x-y*y)**2*(.72+.18*sin(11*x+sin(13*y))*cos(15*y)+.08*cos(x*17+y*24))
  bytes.set([255,255,255,Math.round(255*a)],4*i)
 }
 const tex=new T.DataTexture(bytes,n,n,T.RGBAFormat);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
export function mist(map,smoke){
 const n=smoke?17:8,mat=new T.MeshBasicMaterial({map,color:smoke?0xaea99d:0xd8e0e2,transparent:true,depthWrite:false,opacity:.24})
 const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,n),p=V(),q=new T.Quaternion(),r=new T.Quaternion(),axis=V(0,0,1),s=V(),matrix=new T.Matrix4()
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 m.boundingSphere=new T.Sphere(V(0,smoke?2:.16,0),smoke?5:.58)
 return {m,draw(camera,time,k,wet,night){
  m.visible=k>0;if(!m.visible)return
  mat.opacity=(smoke?.165:.30)*k*(wet?1.24:1)*(1-.5*night)
  for(let i=0;i<n;i++){
   const u=(time*(smoke?.182:.64)+i/n)%1,a=time*.81+u*6
   const w=smoke?.20+1.28*u:.042+.12*u,b=w*min(1,(1-u)*3)
   p.set(smoke?u*u*(1.68+.37*cos(time*.37))+.115*u*sin(a*2.3):.039*cos(i*5+u)+u*.034*sin(a),u*(smoke?3.95:.38),
    smoke?.21*u*cos(a):.044*sin(i*4+u))
   q.copy(camera.quaternion).multiply(r.setFromAxisAngle(axis,i*6.83+a*.42))
   m.setMatrixAt(i,matrix.compose(p,q,s.set(b,b*1.26,1)))
  }
  m.instanceMatrix.needsUpdate=true
 }}
}

// Water in the tin follows the world vertical, even when the bail twists.
// The rolled rim hides a few mm of the edge. No spills or lost progress.
function carriedWater(t,put,water,snow,hands,at,roots){
 const g=new T.CircleGeometry(1,28).rotateX(-PI/2),p=g.attributes.position,flat=p.array.slice()
 const m=put(t.root,new T.Mesh(g,water),'bucket water'),q=new T.Quaternion(),up=V(),was=V(),v=V(),drift=V(),oldMass=t.mass
 m.userData.trim=true;g.boundingSphere=new T.Sphere(V(0,.125,0),.245)
 let level=0,first=true,oldX=0,oldZ=0,oldBase=-1
 function weigh(mass){
  if(t.mass===mass)return
  t.mass=mass
  if(t.colliders?.length){
   for(const c of t.colliders){
    c.setMass(mass/t.colliders.length);c.setContactForceEventThreshold(mass*26)
   }
   t.body?.recomputeMassPropertiesFromColliders()
  }
 }
 // Borrow the existing bail only for the working pose. Letting go, aiming
 // away or walking away always hands the bucket straight back to the player.
 const goal=V(),upright=new T.Quaternion(),tilted=new T.Quaternion().setFromAxisAngle(V(1,0,0),-1.13)
 // Turn the grip clear of the jet. Bring the rim round the riser before
 // sliding in below the nut, from either side of the stone.
 const across=new T.Quaternion().setFromAxisAngle(V(0,1,0),PI/2)
 const elbow=V(),slide=V()
 let station=null,pour=0,bend=0
 function pose(key,tip,seat=null){
  if(t.wield!==wield||hands.held!==t)return
  station=roots[key];pour=bend=0
  if(seat)goal.copy(seat)
  else if(key==='tap'){
   const from=t.root.position,c=station.position
   goal.set(.171,.075,0)
   if(Math.hypot(from.x-c.x-.171,from.z-c.z)>.1||from.y-c.y>.09){
    elbow.set(.365,.095,from.z<c.z?-.285:.285).add(c)
    slide.set(.308,.075,0).add(c)
    bend=1
   }
  }
  else if(key==='stove')goal.set(0,.69,-.075)
  else if(key==='spring')goal.set(.224,ground(at.spring[0]+.224,at.spring[2]-.752)-at.spring[1]+.025,-.752)
  else if(key==='basin'){
   if(tip){goal.set(0,.956,.232);pour=1}
   else goal.set(0,.815,-.043)
  }else{station=null;return}
  goal.add(station.position)
 }
 function wield(dt,on,eye){
  if(!station||on||hands.hover?.thing?.root!==station||eye.distanceToSquared(goal)>2.45**2){
   station=null;pour=0;return false
  }
  const root=t.root,k=1-Math.exp(-max(0,dt)*(station===roots.tap?19:12))
  const to=bend===1?elbow:bend===2?slide:goal
  root.position.lerp(to,k)
  if(bend&&root.position.distanceToSquared(to)<.049**2)bend=bend===1?2:0
  if(pour===1&&root.position.distanceToSquared(goal)<.04**2)pour=2
  root.quaternion.slerp(station===roots.tap?across:pour===2?tilted:upright,k)
  if(pour===2&&root.quaternion.angleTo(tilted)<.035)pour=3
  if(pour===3&&root.quaternion.angleTo(upright)<.025){station=null;pour=0}
  return true
 }
 if(!t.wield)t.wield=wield
 const thread=put(roots.land,new T.Mesh(new T.CylinderGeometry(.009,.006,1,6).translate(0,-.5,0),water),'pour')
 thread.visible=false
 const ice=put(t.root,new T.Mesh(new T.SphereGeometry(.125,15,9).scale(1,.48,1),snow),'bucket snow',[0,.2,0])
 ice.userData.trim=true
 return {pose,dispose(){
  if(t.wield===wield)delete t.wield
  weigh(oldMass);m.removeFromParent();ice.removeFromParent()
 },draw(s,dt,k,time){
  if(hands.held!==t){station=null;pour=0}
  thread.visible=pour===2&&t.root.quaternion.angleTo(tilted)<.52
  if(thread.visible){
   thread.position.set(0,.249,-.135).applyQuaternion(t.root.quaternion).add(t.root.position)
   thread.scale.y=max(0,thread.position.y-at.basin[1]-.777)
  }
  ice.visible=s.ice;m.visible=s.bucket>0
  weigh(oldMass+(s.ice?1.1:s.bucket))
  level=first?s.bucket:ease(level,s.bucket,k)
  if(dt>0&&!first)v.subVectors(t.root.position,was).multiplyScalar(1/dt).clampLength(0,2)
  was.copy(t.root.position);first=false
  if(!m.visible)return
  q.copy(t.root.quaternion).invert();up.set(0,1,0).applyQuaternion(q)
  drift.lerp(v.applyQuaternion(q),k)
  const base=.035+.055*level,ny=max(.34,up.y),motion=t.held?.05*sin(time*5):0
  const dx=up.x/ny+.072*drift.x+motion,dz=up.z/ny+.072*drift.z
  if(abs(oldBase-base)+abs(oldX-dx)+abs(oldZ-dz)<.0002)return
  oldBase=base;oldX=dx;oldZ=dz
  for(let j=0;j<p.count;j++){
   const x=flat[j*3],z=flat[j*3+2],h=min(.237,max(.023,base-(x*dx+z*dz)*.115)),r=.099+h*.139
   p.setXYZ(j,x*r,h,z*r)
  }
  p.needsUpdate=true;g.computeVertexNormals()
 }}
}

function jet(put,parent,at,name,water){
 const g=new T.CylinderGeometry(.009,.005,1,7,9,true).translate(0,-.5,0)
 const m=put(parent,new T.Mesh(g,water),name,at),p=g.attributes.position,flat=p.array.slice()
 const ring=put(parent,new T.Mesh(new T.RingGeometry(.78,1,23).rotateX(-PI/2),water),name+' ripple')
 return (time,fall,live)=>{
  m.visible=ring.visible=live
  if(!live)return
  m.scale.y=fall
  for(let i=0;i<p.count;i++){
   const y=-flat[i*3+1],a=y*13-time*11,x=flat[i*3],z=flat[i*3+2]
   p.setXYZ(i,x*(1+.13*cos(a))+.003*y*sin(a),-y,z+.002*y*cos(a))
  }
  p.needsUpdate=true
  ring.position.set(at[0],at[1]-fall+.002,at[2]);ring.scale.setScalar(.011+.055*((time*2.6)%1))
 }
}

// Only the free length needs bending. The last few centimetres follow the
// union's rotation. Between hand and earth, let the rubber hang on the slope.
function looseEnd(material){
 const rows=13,sides=6,g=new T.CylinderGeometry(.014,.014,1,sides,rows,true)
 const p=g.attributes.position,n=g.attributes.normal
 p.setUsage(T.DynamicDrawUsage);n.setUsage(T.DynamicDrawUsage)
 const m=new T.Mesh(g,material),centres=Array.from({length:rows+1},()=>V())
 const to=V(),last=V(Infinity,0,0),back=V(),along=V(),a=V(),b=V(),r=V()
 let anchor=null
 m.receiveShadow=true;g.boundingSphere=new T.Sphere()
 function show(start,end){
  if(!end){m.visible=false;anchor=null;return}
  to.set(0,.04,-.116).applyQuaternion(end.quaternion).add(end.position)
  const span=to.distanceTo(start)
  // Outside the gully the union lifts off the pipe. It snaps back over its
  // own line when carried across it. Never trail through a wall or a room.
  m.visible=span>.02&&span<3.2
  if(!m.visible||anchor===start&&last.distanceToSquared(to)<1e-6)return
  anchor=start;last.copy(to)
  back.set(0,0,-1).applyQuaternion(end.quaternion)
  for(let i=0;i<=rows;i++){
   const t=i/rows,c=centres[i]
   c.lerpVectors(start,to,t)
   if(i&&i<rows){
    c.y=max(ground(c.x,c.z)+.013,c.y-min(span,.95)*1.44*t*(1-t))
    if(i===rows-1)c.lerp(r.copy(to).addScaledVector(back,.073),.68)
   }
  }
  // Transport the radial frame instead of twisting at a vertical tangent.
  a.set(1,0,0)
  for(let i=0,j=0;i<=rows;i++){
   along.subVectors(centres[min(rows,i+1)],centres[max(0,i-1)]).normalize()
   if(abs(a.dot(along))>.985)abs(along.z)<.7?a.set(0,0,1):a.set(0,1,0)
   b.crossVectors(along,a).normalize();a.crossVectors(b,along).normalize()
   for(let k=0;k<=sides;k++,j++){
    const angle=-TAU*k/sides
    r.copy(a).multiplyScalar(cos(angle)).addScaledVector(b,sin(angle))
    n.setXYZ(j,r.x,r.y,r.z)
    r.multiplyScalar(.014).add(centres[i]);p.setXYZ(j,r.x,r.y,r.z)
   }
  }
  p.needsUpdate=n.needsUpdate=true
  g.computeBoundingSphere()
 }
 return {m,show}
}

// Unreel along the surveyed bends, at ground height even on the steep bank.
// Moving the brass end only changes a draw range on the one buried-line run.
function supply(at){
 const [x,y,z]=at.tap,[cx,cy,cz]=at.coil,[bx,by,bz]=at.basin
 const line=hose(x-.226,z-.011).map(p=>[...p]);line[0]=[cx,cz]
 const len=length(line),n=Math.ceil(len*5),points=[V(cx,cy+.21,cz)]
 for(let i=1;i<n;i++){
  const [a,b]=along(line,i*len/n)
  points.push(V(a,ground(a,b)+.014,b))
 }
 points.push(V(x-.226,y+.015,z-.011))
 const split=points.length-1
 for(let i=1;i<=13;i++){
  const t=i/13,u=x-.226+(bx-x+.226)*t,v=z-.011+(bz-z-.259)*t
  points.push(V(u,ground(u,v)+.012,v))
 }
 const path=new T.CatmullRomCurve3(points),g=new T.TubeGeometry(path,points.length-1,.014,6,false)
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x1e2625,roughness:.65}))
 m.receiveShadow=true
 let last=-1,lastX=Infinity,lastZ=Infinity
 const tail=looseEnd(m.material),join=V()
 return {m,tail:tail.m,show(laid,end,inside){
  m.visible=laid||!!end
  const carrying=!laid&&!!end
  let steps=points.length-1
  if(!carrying)lastX=lastZ=Infinity
  else{
   const {x,z}=end.position
   if(last>=0&&abs(x-lastX)+abs(z-lastZ)<.055)steps=last
   else{
    lastX=x;lastZ=z
    let d=Infinity
    for(let i=1;i<=split;i++){
     const a=points[i],f=(a.x-x)**2+(a.z-z)**2
     if(f<d){d=f;steps=i}
    }
   }
  }
  if(steps!==last){
   last=steps;g.setDrawRange(0,steps*36)
   path.getPointAt(steps/(points.length-1),join)
  }
  tail.show(join,carrying&&!inside?end:null)
 }}
}

export function elements(game,at,roots,w){
 const {camera,hands}=game,{s,weather}=w,undo=[],mine=[],made=new Set()
 const put=(g,m,name,p)=>{
  m.name='winter '+name;m.userData.solid=false;m.raycast=()=>{}
  if(p)m.position.set(...p)
  g.add(m);mine.push(m);made.add(m.material);return m
 }
 function lamp(id,point,weight,color){
  const c=game.lamps?.claim('winter '+id,weight)
  if(!c?.at)return null
  c.power=0;c.at.set(...point)
  if(c.hue){
   c.hue.set(color)
   const h=c.hue;c.hue.multiplyScalar(1/(.2126*h.r+.7152*h.g+.0722*h.b))
  }
  undo.push(()=>c.free());return c
 }
 const [x,y,z]=at.stove,[a,b,c]=at.lamp
 const fire=lamp('grate',[x,y+.416,z-.345],.62,0xff943f)
 const light=lamp('shade',[a,b-.484,c],.86,0xffce91)
 const bulb=put(roots.lamp,new T.Mesh(new T.SphereGeometry(.045,12,10).scale(1,1.25,1),
  new T.MeshStandardMaterial({color:0xd9d1b9,roughness:.36,emissive:0xffc280})),'bulb',[0,-.396,0])
 const tell=put(roots.battery,new T.Mesh(new T.BoxGeometry(.095,.01,.003),
  new T.MeshStandardMaterial({color:0x1c211c,emissive:0xaebc72})),'charge',[0,.298,.144])
 const coal=put(roots.stove,new T.Mesh(new T.BoxGeometry(.35,.021,.285),
  new T.MeshBasicMaterial({color:0xff5916})),'coal bed',[0,.302,0])
 const f=flame()
 put(roots.stove,f.m,'flame',[0,.321,.031])
 const soot=put(roots.door,new T.Mesh(new T.PlaneGeometry(.43,.25),
  new T.MeshBasicMaterial({color:0x291b17,transparent:true,depthWrite:false})),'smoked glass',[.214,0,-.012])
 const map=vapour(),smoke=mist(map,true),steam=mist(map,false)
 put(roots.cap,smoke.m,'smoke',[0,.126,0])
 put(roots.basin,steam.m,'steam',[0,.79,0])
 const water=new T.MeshStandardMaterial({color:0x76b8c7,roughness:.14,metalness:.18,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide,emissive:0x0b191d,emissiveIntensity:.29})
 const snow=new T.MeshStandardMaterial({color:0xe0ebf3,roughness:.93})
 made.add(snow)
 const vessel=hands.get('bucket'),bucket=vessel&&carriedWater(vessel,put,water,snow,hands,at,roots)
 const rising=bucket&&mist(map,false)
 if(rising)put(roots.land,rising.m,'bucket steam')
 const bowl=put(roots.basin,new T.Mesh(new T.CircleGeometry(.207,31).rotateX(-PI/2),water),'bowl water',[0,.777,0])
 const tap=jet(put,roots.tap,[.13,.544,0],'draw',water)
 const spring=jet(put,roots.spring,[.224,.171,-.752],'overflow',water)
 const basin=jet(put,roots.basin,[0,1.274,-.067],'wash',water)
 const [sx,sy,sz]=at.spring,outfall=sy+.171-ground(sx+.224,sz-.752)-.009
 const rivulet=put(roots.spring,new T.Mesh(new T.CircleGeometry(.137,23).rotateX(-PI/2),water),'rill',[.224,.171-outfall,-.752])
 rivulet.rotation.x=-.28;rivulet.scale.x=1.62
 const line=supply(at);put(roots.land,line.m,'supply');put(roots.land,line.tail,'tail')
 const ice=put(roots.tap,new T.Mesh(new T.ConeGeometry(.011,.103,7).rotateZ(PI),snow),'icicle',[.13,.498,0])
 const rain=put(roots.panel,new T.InstancedMesh(new T.SphereGeometry(1,5,4),water,38),'raindrops')
 const mx=new T.Matrix4()
 for(let i=0;i<rain.count;i++){
  const r=.0025+.003*(.5+.5*sin(i*54))
  rain.setMatrixAt(i,mx.makeScale(r,r*1.62,r*.55).setPosition(.51*sin(i*57.3),.39*sin(i*31.847),.072))
 }
 game.dress?.(line.m.material);game.dress?.(water);game.dress?.(snow)
 const far=(p,r)=>camera.position.distanceToSquared(p)>r*r
 let heat=s.fire===2?1:s.fire?.23:0
 function tick(dt,first){
  const time=hands.time??game.world?.now??0,k=first?1:1-Math.exp(-max(0,dt)*8)
  const hot=w.warm(),night=weather.dusk,high=s.fire===2
  heat=ease(heat,hot?high?1:.22:0,k)
  const flamePower=heat*(.95+.05*sin(13*time)*cos(5.54*time))
  if(fire)fire.power=.62*flamePower
  if(light)light.power=weather.light*.96
  bulb.material.emissiveIntensity=weather.light*2.35
  tell.material.emissiveIntensity=weather.charge
  soot.material.opacity=min(.29,.06+s.soot*.023)
  coal.visible=hot;coal.material.color.setRGB(flamePower*1.64,flamePower*.26,flamePower*.026)
  f.draw(time,far(roots.stove.position,12)?0:flamePower)
  const draught=w.installed()?max(s.fire,w.rooms.draught('sole')):0
  smoke.draw(camera,time,!draught||far(roots.cap.position,100)?0:draught===2?1:.49,weather.snow,night)
  steam.draw(camera,time,s.bowl==='warm'&&!far(roots.basin.position,10)?1:0,weather.snow,night)
  bucket?.draw(s,dt,k,time)
  const p=vessel?.root.position,t=at.tap
  if(rising){
   rising.m.position.copy(p);rising.m.position.y+=.04+s.bucket*.055
   rising.draw(camera,time,s.hot&&s.bucket&&!far(p,8)?.8:0,weather.snow,night)
  }
  const wet=w.runs()&&s.flow
  const surface=wet&&w.underTap(vessel)?p.y+.035+s.bucket*.055:at.stone[1]
  tap(time,t[1]+.544-surface,wet&&!far(roots.tap.position,23))
  ice.visible=weather.snow&&!weather.rain&&!wet&&!s.source
  rivulet.visible=s.source
  const level=p?p.y+.035+s.bucket*.055:0
  const catchSpring=p&&Math.hypot(p.x-sx-.224,p.z-sz+.752)<.124&&level<sy+.17
  const b=at.basin,catchBasin=p&&Math.hypot(p.x-b[0],p.z-b[2]+.067)<.13&&level>b[1]+.777&&level<b[1]+1.27
  spring(time,catchSpring?min(outfall,sy+.171-level):outfall,s.source&&!far(roots.spring.position,22))
  basin(time,catchBasin?b[1]+1.274-level:.497,w.branch()&&!far(roots.basin.position,21))
  bowl.visible=!!s.bowl||w.branch()
  if(bowl.visible)bowl.position.y=.777+.0013*sin(time*7.3)
  rain.visible=weather.rain;rain.count=Math.ceil(weather.wet*rain.instanceMatrix.count)
  const end=hands.get('winter hose')?.root,h=end?.position
  line.show(s.line,end,h&&game.walk?.ways?.room?.(h.x,h.y,h.z))
 }
 return {tick,pose:bucket?.pose,dispose(){
  bucket?.dispose()
  for(const f of undo)f()
  for(const m of mine){m.removeFromParent();m.geometry.dispose();if(m.isInstancedMesh)m.dispose()}
  for(const m of made)m.dispose()
  map.dispose()
 }}
}
