import {ground,cabins} from './world.js'
import {sound} from './sound.js'
import {trodden as pathDistance,snowAt} from './landscape.js'
import {leaves,ahead,patience,walked,lean} from './leaves.js'
import {MathUtils,Vector3,Raycaster} from 'three'
const {clamp}=MathUtils
export function indoors(x,z){
 if(Math.hypot(x-6,z-1)<2.3)return 'tent'
 for(const h of cabins){
  const c=Math.cos(h.angle),s=Math.sin(h.angle)
  if(Math.abs((x-h.x)*c-(z-h.z)*s)<3.94&&Math.abs((z-h.z)*c+(x-h.x)*s)<2.85)return h.id
 }
 return ''
}
export function walker(game){
 const inside=(x,z)=>{
  const zone=indoors(x,z),f=game.state?.farm
  return f&&(zone==='tent'?f.camp<2:f.base[zone]<8)?'':zone
 }
 let foot=0,nextStep=.71,paving
 const groundRay=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,2)
 function underfoot(x,z,sky){
  if(inside(x,z))return 'wood'
  if(game.brook?.at(x,z)?.depth>.012&&!(sky.snow>.38&&sky.index===1))return 'water'
  if(sky.snow>.38)return 'snow'
  // Cast once per footfall. The causeway draw range advances as stones are laid.
  paving??=game.scene?.getObjectsByProperty('name','Hand-set schist').find(o=>!o.isInstancedMesh)
  if(paving?.visible){
   groundRay.ray.origin.set(x,ground(x,z)+.93,z)
   if(groundRay.intersectObject(paving,false).length)return 'stone'
  }
  const d=pathDistance(x,z),woods=z>13||x<-20
  if(d<.61)return woods?'trail':'gravel'
  return woods&&sky.index===0?'leaves':'grass'
 }
 let {camera,blocked}=game,keys=new Set(),x=-2.78,z=18.48,yaw=-.025,pitch=-.196,vx=0,vz=0,stride=0,step=0,bob=0,auto=null,joy={x:0,y:0},duck=0
 const spool=new Vector3(),smooth=!matchMedia('(prefers-reduced-motion:reduce)').matches
 const width=180,height=200,unit=.23
 const caches=new Map([.98,.63,.21].map(m=>[m,new Int8Array(width*height)]))
 let free=caches.get(.98)
 const bx=u=>u%width*unit-30,bz=u=>Math.floor(u/width)*unit-9.36
 let clearance=.98
 function open(k){return free[k]?free[k]===1:(free[k]=(blocked(bx(k),bz(k),.281)||game.crowded(bx(k),bz(k),clearance))?2:1)===1}
 function line(a,b,c,d,r=.25){
  let n=Math.ceil(Math.hypot(c-a,d-b)/.105)
  for(let i=1;i<=n;i++)if(blocked(a+(c-a)*i/n,b+(d-b)*i/n,r)||(r>.244&&game.crowded(a+(c-a)*i/n,b+(d-b)*i/n,clearance-.058)))return false
  return true
 }
 let obstacles=''
 function plan(dest,origin=[x,z]){
  // Routes treat every door as something that opens.
  leaves.planning=true
  try{
  for(const buffer of [.98,.63,.21]){
    clearance=buffer
    const route=search(dest,origin)
    if(route!==null)return route
  }
  }finally{leaves.planning=false}
  return null
 }
 function search(dest,origin){
  free=caches.get(clearance)
  const status=game.solids.filter(o=>o[5]).map(o=>Number(o[5].visible)).join('')+game.obstacles.map(o=>o.at?.()||'')
  if(status!==obstacles){for(const f of caches.values())f.fill(0);obstacles=status}
  const [a,b]=origin
  let start=clamp(Math.round((a+30)/unit),1,width-2)+clamp(Math.round((b+9.36)/unit),1,height-2)*width
  let seen=new Int32Array(free.length),q=new Int32Array(free.length),n=0,j=0,end=-1,best=1e8
  // Start from a reachable cell even if standing against a wall.
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    let k=start+dy*width+dx
    if(k<0||k>=free.length||!open(k)||!line(a,b,bx(k),bz(k),.244))continue
    seen[k]=-1;q[n++]=k
  }
  while(j<n){
   let k=q[j++],u=bx(k),w=bz(k)
   const dx=dest.pos.x-u,dz=dest.pos.z-w
   const d=Math.abs(dx)>3.55||Math.abs(dz)>3.55?Infinity:Math.hypot(dx,dz)
   if(d<=(dest.id==='cargo'?2.13:dest.id==='solar'?2.5:dest.id==='snow'?3.55:dest.id==="guest"?2.72:dest.id.match(/^[AB](roof|gutter|beam)$/)?3.25:1.55)&&(!dest.id.match(/^[AB](home|fire|sketch)$/)||indoors(u,w)===dest.id[0])&&(!dest.id.match(/^[AB](entry|beam|wall|gutter|roof|sill)$/)||!indoors(u,w))){
    let r=dest.id==='cargo'?Math.hypot(u-dest.pos.x,w-dest.pos.z-1.78):dest.id==='solar'?Math.hypot(u-8.15,w-6.49):dest.id==='snow'?Math.hypot(u-8.06,w-5.66):dest.id==="guest"?Math.hypot(u-4.34,w-7.94):Math.abs(d-(dest.id.match(/^[AB](roof|gutter|beam)$/)?2.95:1.18))+ (dest.id.match(/^[AB](roof|gutter|beam|entry)$/)&&w<dest.pos.z+.7?6:0)+.05*Math.hypot(u-a,w-b)
    if(r<best){end=k;best=r}
   }
   for(let idx=0;idx<4;idx++){
    const delta=idx===0?-1:idx===1?1:idx===2?-width:width
    const next=k+delta
    if(next<=0||next>=free.length||seen[next]||!open(next))continue
    seen[next]=k;q[n++]=next
   }
  }
  if(end<0)return null
  const points=[]
  while(end>0){points.push([bx(end),bz(end)]);end=seen[end]}
  let result=[],u=a,w=b
  while(points.length){
   let k=points.findIndex(p=>line(u,w,...p,.247));if(k<0)return null
   const point=points[k];result.push(point);u=point[0];w=point[1];points.length=k
  }
  // Line up with the open canvas instead of brushing an entrance fold.
  if(inside(a,b)==='tent'&&dest.id!=='rest'&&line(a,b,6,2.7,.247)&&line(6,2.7,6,4.06,.247)){
    const i=result.findIndex(([ex,ez])=>ez>3.66&&line(6,4.06,ex,ez,.247))
    if(i>=0)return [[6,2.7],[6,4.06],...result.slice(i)]
  }
  return result
 }
 function route(dest,finish){const path=plan(dest);if(!path?.length)return false
  auto={path,dest,finish,age:0};keys.clear();return true}
 function stop(){keys.clear();joy.x=joy.y=0;vx=vz=0;auto=null}
 function aim(dx,dy){yaw-=dx;pitch=clamp(pitch-dy,-1.34,1.24);auto=null}
 // Benches, chairs, a log by the fire. Any step stands you up again.
 const body={x,z}
 // A door swinging in makes the walker step back. False when there is no room.
 function shove(dx,dz){
  if(seat)return false
  body.x=x;body.z=z
  if(!blocked(x+dx,z+dz,.239))x+=dx,z+=dz
  else if(!blocked(x+dx,z,.239))x+=dx
  else if(!blocked(x,z+dz,.239))z+=dz
  else return false
  body.x=x;body.z=z;return true
 }
 let seat=null,low=0,eye=1.1
 function sit(to){stop();seat={...to,back:[x,z]};eye=to.eye??1.12;if(to.yaw!=null){const from=yaw;yaw=from+Math.atan2(Math.sin(to.yaw-from),Math.cos(to.yaw-from))}}
 function stand(){if(!seat)return;const back=seat.exit||seat.back;seat=null;if(!blocked(...back))[x,z]=back}
 function place(a,b,c,d){stop();seat=null;low=0;x=a;z=b;yaw=c;pitch=d}
 function approach(a,b,s){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*s}
 function tick(dt,climate,boost){
  const k=c=>keys.has(c)?1:0
  let dx=k('KeyD')-k('KeyA')+joy.x,dy=k('KeyW')-k('KeyS')-joy.y
  if(seat){
   if(dx||dy||auto)stand()
   else{
    const turn=k('ArrowRight')-k('ArrowLeft')+k('KeyX')-k('KeyZ'),nod=k('ArrowDown')-k('ArrowUp')
    if(turn||nod)aim(turn*dt*1.59,nod*dt*1.32)
    const a=1-Math.exp(-dt*7);x+=(seat.x-x)*a;z+=(seat.z-z)*a;low+=(1-low)*a;vx=vz=bob=0
    return
   }
  }else low+=(0-low)*(1-Math.exp(-dt*8))
  let dyaw=k('ArrowRight')-k('ArrowLeft')+k('KeyX')-k('KeyZ'),dpitch=k('ArrowDown')-k('ArrowUp')
  if(dyaw||dpitch||dx||dy)aim(dyaw*dt*1.59,dpitch*dt*1.32)
  const pace=(1+.1*(boost||0))*(game.haul??1)
  let speed=(k('ShiftLeft')||k('ShiftRight')?4.15:2.16)*pace,mag=Math.max(1,Math.hypot(dx,dy))
  let tx=(Math.cos(yaw)*dx-Math.sin(yaw)*dy)*speed/mag,tz=(-Math.sin(yaw)*dx-Math.cos(yaw)*dy)*speed/mag
  const oldX=x,oldZ=z
  leaves.body=body;body.x=x;body.z=z
  if(auto){
    vx=vz=0
    const p=auto.path[0]
    if(p){
     const a=p[0]-x,b=p[1]-z,d=Math.hypot(a,b),da=Math.min(2.29*pace*dt/d,1)
     ahead(auto.path,x,z)
     if(blocked(x+a*da,z+b*da,.239)){if(!patience(dt))auto=null;return}
     walked()
     x+=a*da;z+=b*da
     const following=auto.path[1], blend=following?.length?clamp(1-d/1.1,0,1)*.84:0
     const turnX=following?following[0]-p[0]:0,turnZ=following?following[1]-p[1]:0,m=Math.hypot(turnX,turnZ)||1
     yaw=approach(yaw,Math.atan2(-a/Math.max(.01,d)*(1-blend)-turnX*blend/m,-b/Math.max(.01,d)*(1-blend)-turnZ*blend/m),1-Math.exp(-dt*6.2));pitch+=(-.132-pitch)*.029
     if(d<.067||da==1){x=p[0];z=p[1];auto.path.shift()}
    }else{
     const {pos}=auto.dest
     yaw=approach(yaw,Math.atan2(x-pos.x,z-pos.z),.118);pitch+=(Math.atan2(pos.y-ground(x,z)-1.59,Math.hypot(x-pos.x,z-pos.z))-pitch)*.118
     if((auto.age+=dt)>(auto.dest.id==='guest'||auto.dest.id==='snow'||auto.dest.id.startsWith('pick')?1.32:.56)){let f=auto.finish;auto=null;f?.()}
    }
  }else{
   vx+=(tx-vx)*.193;vz+=(tz-vz)*.193
   lean(tx,tz,dt)
   if(!blocked(x+vx*dt,z))x+=vx*dt;else vx=0
   if(!blocked(x,z+vz*dt))z+=vz*dt;else vz=0
  }
  let delta=Math.hypot(x-oldX,z-oldZ);stride+=delta;step+=delta
  bob+=(Math.min(1,delta/(dt*2))-bob)*.138
  duck+=((k('KeyC')?.53:0)-duck)*.143
  if(step>nextStep){
    step-=nextStep;foot++
    nextStep=(auto?.98:.91)+.065*Math.sin(foot*1.92)+.021*Math.sin(stride*.67)
    const side=foot%2?.091:-.091
    const surface=underfoot(x+Math.cos(yaw)*side,z-Math.sin(yaw)*side,climate)
    const depth=surface==='snow'?Math.min(1,climate.snow*.32+snowAt(x,z)*11):0
    if(depth)nextStep-=depth*(.082+.037*Math.sin(foot*2.47))
    const fx=surface==='wood'?'floor':surface==='snow'||surface==='leaves'?surface:'step'
    sound(fx,(foot%2?.64:.56)+.031*Math.sin(foot*1.4),{surface,foot,wet:climate.rain,speed:delta/dt,depth})
  }
 }
 function draw(menu=false,t=0){
  let h=inside(x,z),y=ground(x,z)+1.635+(!h?0:h==='tent'?.184:.111)-duck-low*(1.635-eye)
  if(menu){
   let narrow=camera.aspect<1.17
   camera.position.set(narrow?1:-4.69,ground(narrow?1:-4.69,18.52)+1.65,18.52)
   camera.rotation.set(-.136+(smooth?.003*Math.sin(t*.23):0),narrow?.111:.067+(smooth?.012*Math.sin(t*.121):0),0)
  }else{
   camera.position.set(x,y+(smooth?.037*Math.sin(stride*3.81)*bob:0),z)
   camera.rotation.set(pitch,yaw,smooth?Math.cos(stride*3.8)*bob*.005:0)
  }
  let fov=menu?clamp(53*1.777/camera.aspect,43,75):clamp((60-11.06*Math.max(0,1-Math.hypot(x+2.78,z-18.48)/5))*Math.pow(1.78/camera.aspect,.34),43,81)
  if(Math.abs(camera.fov-fov)>.015){camera.fov=fov;camera.updateProjectionMatrix()}
  camera.updateMatrixWorld()
 }
 return {tick,draw,stop,route,aim,place,shove,keys,joy,plan,sit,stand,get seat(){return seat},get moving(){return Math.hypot(vx,vz)>.12||!!auto},get data(){return {x,z,yaw,pitch,vx,vz,location:inside(x,z),route:auto?.dest.id||null}},get routeName(){return auto?.dest.label}}
}
