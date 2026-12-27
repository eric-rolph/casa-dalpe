import * as T from 'three'

// The terrace is level here, all the way out to the rim stones. Store
// metres relative to its centre so the planting survives camera changes.
const X=8.1,Z=8.42,A=1.69,B=1.13,limit=180
const {sin,cos,PI,hypot}=Math, tau=PI*2, clamp=T.MathUtils.clamp
const varieties=[
 ['daisy','Daisy','#fff6ca'],['poppy','Poppy','#ff634d'],
 ['violet','Violet','#ac92ff'],['lift','Lift','#beceac']
]
const inside=(x,z)=>(x/A)**2+(z/B)**2<=1
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

// Each plant is one indexed mesh. The folds, veins, curved stem, leaves
// and pollen dome share a material with the other stems in its species.
// stage: 0 in bloom, 1 dry seed heads for the winter, 2 in bud.
function wildflower(k,stage=0){
 const dry=stage===1,bud=stage===2
 const positions=[],colors=[],indices=[],random=rng(7123+k*347)
 const height=[.421,.505,.338][k],radius=[.069,.081,.063][k]
 const color=new T.Color()
 function point(x,y,z,base,tip,t,light=1){
  positions.push(x,y,z)
  color.setHex(base).lerp(other.setHex(tip),t).multiplyScalar(light)
  colors.push(color.r,color.g,color.b)
 }
 const other=new T.Color()
 function surface(n,m,fn){
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const b=positions.length/3
   fn(i/n,j/m)
   if(i&&j)indices.push(b-m-2,b-1,b,b-m-2,b,b-m-1)
  }
 }
 const bend=t=>.042*t*t-.023*sin(PI*t)
 surface(6,5,(t,u)=>{
  const r=.006-.0029*t
  point(bend(t)+r*cos(tau*u),t*(height+.012)-.012,r*sin(tau*u),dry?0x57402a:0x4a5b25,dry?0x927147:0xa7c35b,t)
 })
 for(let i=0;i<6;i++){
  const a=i*2.4,l=(.144-.011*i)*(dry?.62:bud?.86:1),h=.09+.108*i,sag=dry?1.9:0
  surface(5,2,(t,u)=>{
   const w=(2*u-1)*(.002+(.021+.009*(k===2))*sin(PI*t)**(k===2?.62:1))
   point(bend(h)+l*t*cos(a)-w*sin(a),h*height+l*(.54*sin(t*2.5)+.28*t-sag*t*t)-Math.abs(w)*(dry?1.5:.38),
    l*t*sin(a)+w*cos(a),dry?0x4a3420:0x294726,dry?0x8a673a:0x94ba45,t,u===.5?1.05:.64)
  })
 }
 const tilt=bud&&k===1?2.5:[.35,.3,.64][k]
 function head(x,y,z,...rgb){
  point(bend(1)+x*cos(tilt)+y*sin(tilt),height+y*cos(tilt)-x*sin(tilt),z,...rgb)
 }
 const count=dry?[7,0,0][k]:bud&&k===1?0:[14,5,5][k]
 for(let i=0;i<count;i++){
  const a=tau*(i+random()*.055)/count
  const size=radius*(.9+random()*.17),lift=random()*.013,shade=.81+.22*random()
  surface(5,k===0?2:6,(t,u)=>{
   const s=2*u-1
   const width=k===0?.014:k===1?.068:i<2?.039:.033
   const w=width*s*(.12+.88*sin(PI*t**1.42)**.47)
   const d=size*(.09+.91*t)*(1-s*s*t*.075)
   const wave=(k===1?.006:.002)*cos(s*8+i)*t*t
   // Closed rays stand up round the disk, dead ones hang from it.
   if(bud||dry){
    const e=bud?.17:.34,far=.013+size*e*(dry?t:sin(t*PI*.62)),up=bud?size*.62*t:-size*.55*t*t
    head(far*cos(a)-w*(bud?.6:.4)*sin(a),up+.004,far*sin(a)+w*(bud?.6:.4)*cos(a),dry?0x8f7448:0xb9c873,dry?0xb79b6c:0xfffced,t,shade*(1-.21*s*s));return
   }
   const y=lift*t+.011*sin(t*3)+(.005*s*s+wave)*t+(k===1?.031*t*t:.001)-.005
   const root=[0xfbd890,0x500d26,0xfff0e5][k]
   const edge=k===0?0xfffced:k===1?(i%2?0xff3921:0xff532c):(i<2?0x6b43f4:0xa678ff)
   head(d*cos(a)-w*sin(a),y,d*sin(a)+w*cos(a),root,edge,Math.min(1,t*(k===0?2.1:1.6)),shade*(1-.21*s*s))
  })
 }
 // The poppy keeps its pepper pot and the violet its three open valves.
 // The poppy bud hangs, green and hairy.
 if(k&&(dry||bud&&k===1)){
  const pot=k===1&&dry?[[0,.003],[.006,.0062],[.017,.0135],[.028,.0128],[.0335,.0088],[.034,.0145],[.0368,.0125],[.0372,0]]:
   k===1?[[-.002,.002],[.006,.0095],[.018,.0125],[.03,.0095],[.037,.004],[.039,0]]:[[0,.002],[.004,.004],[.012,.0052],[.02,.0034],[.026,0]]
  surface(pot.length-1,10,(t,u)=>{
   const [y,r]=pot[Math.round(t*(pot.length-1))],rib=1+(dry?.09:.05)*cos(u*tau*(k===1?10:3))
   head(r*rib*cos(u*tau),y,r*rib*sin(u*tau),dry?0x6d5230:0x4d6a2f,dry?0xa88858:0x8aa650,t,.8+.3*(rib-.9)*2)
  })
 }else{
  const disk=[.024,.022,.012][k]
  surface(4,14,(t,u)=>{
   const r=disk*cos(t*1.57)
   head(r*cos(u*tau),.001+disk*.71*sin(t*1.57),r*sin(u*tau),
    k===1?0x30162c:dry?0x3e2a18:0xdc6d04,k===1?0x707135:dry?0x7d5c33:0xffcf20,t)
  })
  for(let i=0;i<11;i++){
   const a=i*2.4,r=disk*(k===1?.94:.29+.052*i)
   surface(1,4,(t,u)=>{
    const w=.0034*(1-t*.95)
    head(r*cos(a)+w*cos(u*tau),disk*(k===1?.52:Math.sqrt(1-(r/disk)**2)*.71)+t*.005,
     r*sin(a)+w*sin(u*tau),k===1?0x1e1328:dry?0x4b331d:0xeb8a08,k===1?0x633354:dry?0x9a7747:0xffec75,t)
   })
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}

function verge(root){
 const random=rng(471),wear=rng(794),rock=new T.Object3D(),n=124
 // Borrow the outcrop's mineral grain and frost, keeping the buried edge
 // darker than the exposed planes even in the shade of the trees.
 const outcrop=root.parent.getObjectByName('Lichened gneiss')
 const geo=outcrop.geometry.clone(),stone=outcrop.material.clone()
 stone.onBeforeCompile=outcrop.material.onBeforeCompile
 stone.customProgramCacheKey=()=>'meadow/gneiss'
 stone.vertexColors=true
 const p=geo.attributes.position,colors=[],moss=new T.Color(0x979254),tint=new T.Color()
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const flake=sin(7*x-3*z+2*y)*cos(4*z+3*y)
  p.setXYZ(i,x+.14*z,y*.82+.09*flake-.13*x,z*(1+.09*flake))
  const dry=clamp(.1+1.5*y+.3*flake,0,1)
  tint.setHex(0xfff9ed).lerp(moss,(1-dry)*.65).multiplyScalar(.47+.81*dry)
  colors.push(tint.r,tint.g,tint.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 const rim=new T.InstancedMesh(geo,stone,n)
 // Soft contact under each chip. A single instanced fan keeps the soil
 // visible between stones and avoids a continuous dark outline.
 const fan=new T.CircleGeometry(1,12).rotateX(-PI/2),shade=[]
 for(let i=0;i<fan.attributes.position.count;i++)shade.push(1,1,1,i===0?.8:0)
 fan.setAttribute('color',new T.Float32BufferAttribute(shade,4))
 const feet=new T.InstancedMesh(fan,new T.MeshBasicMaterial({
  color:0x21190d,vertexColors:true,transparent:true,depthWrite:false
 }),n)
 for(let i=0;i<n;i++){
  const a=tau*(i+random()*.72)/n,d=.109+.037*sin(7*a)+random()*.092
  const scale=.037+.073*random()**1.6
  rock.position.set((A+d)*cos(a),-.006,(B+d)*sin(a))
  rock.scale.set(scale*(.53+.51*random()),scale*(.47+.47*random()),scale*(.58+.29*wear()))
  const yaw=-a+random()*2.9
  rock.rotation.set(random()*.4-.2,yaw,random()*.35-.18,'YXZ')
  rock.updateMatrix();rim.setMatrixAt(i,rock.matrix)
  rim.setColorAt(i,tint.setHex([0xebe2d4,0xfff2da,0xd3d1c8,0xe7e0c6][Math.floor(wear()*4)]).multiplyScalar(1.12+.63*wear()))
  rock.position.y=.002
  rock.rotation.set(0,yaw,0)
  rock.scale.multiplyScalar(1.65)
  rock.updateMatrix();feet.setMatrixAt(i,rock.matrix)
 }
 rim.castShadow=rim.receiveShadow=true;root.add(rim,feet)
}

export function meadow(game,state){
 const {scene,camera,renderer}=game,root=new T.Group()
 root.name='Prato · Wildflowers';root.position.set(X,0,Z);scene.add(root)
 verge(root)
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83})
 const fields=[0,1,2].map(k=>{
  const mesh=new T.InstancedMesh(wildflower(k),material,limit*4+36)
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.24,0),2.4)
  mesh.castShadow=mesh.receiveShadow=true;mesh.count=0;root.add(mesh)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
 })
 // The flowers go through the year. In October a poppy is a dry pepper pot up
 // here. A painter always sees them in bloom.
 const shapes=new Map(),seasonal=[[0,1,0],[1,1,1],[2,2,0],[0,0,0]];let year=0,painting=false,sunk=0
 function dress(){
  const row=painting?seasonal[3]:seasonal[year];sunk=!painting&&year===1?1:0
  fields.forEach((field,k)=>{const key=k*3+row[k];let g=shapes.get(key);if(!g)shapes.set(key,g=row[k]?wildflower(k,row[k]):field.geometry);if(field.geometry===g)return;field.geometry=g;renderer.shadowMap.needsUpdate=true})
 }
 fields.forEach((field,k)=>shapes.set(k*3,field.geometry))
 const dummy=new T.Object3D(),stems=[],births=new WeakMap()
 // Little clumps beyond the loose stones frame the otherwise open patch.
 const border=[[-1.52,-1,0,5662],[1.55,-.99,1,32],[1.4,1.05,2,46856],
  [-1.66,.84,0,142],[-1.84,.56,2,4123],[.83,-1.37,0,9734],[1.72,-.8,1,9824]]
 let data,clock=0,planted=0,brush=null,shadowAt=Infinity,night=0
 function arrange(){
  stems.length=0
  const sizes=[0,0,0]
  function cluster(item,wild){
   const [x,z,k,seed]=item
   const random=rng(seed),angle=tau*random(),n=3+(random()>.66)
   const hues=[0xfffbee,0xffeccc,0xfffcfd,0xf2f6ff,0xfaf0ff]
   for(let j=0;j<n;j++){
    const a=angle+2.4*j,d=j?.081+random()*.052:0
    const index=sizes[k]++,scale=(wild?.86:1)*(j?.67+.38*random():.96+.29*random())
    const birth=(births.get(item)??-1)+j*.045
    stems.push({x:x+d*cos(a),z:z+d*sin(a),rot:-a,lean:.03+random()*.128,scale,k,index,birth})
    fields[k].setColorAt(index,new T.Color(hues[Math.floor(random()*hues.length)]))
   }
  }
  for(const item of data.beds)cluster(item,false)
  planted=stems.length
  for(const item of border)cluster(item,true)
  fields.forEach((field,i)=>{field.count=sizes[i];field.instanceColor.needsUpdate=true})
  shadowAt=clock+.66
  pose()
 }
 function pose(){
  for(const {x,z,k,index,scale,birth,rot,lean} of stems){
   const t=clamp((clock-birth)/.435,0,1)
   const growth=.002+.998*(1+(t-1)**2*(2.5*t-1))
   const phase=4*x+z+clock*2.1
   let wind=0,touch=0
   if(!reduced){
    wind=.041*sin(phase)+.023*sin(phase*.39+clock*1.2)
    if(brush)touch=.42*Math.max(0,1-hypot(x-brush.x,z-brush.z)/.42)
   }
   dummy.position.set(x,-.06*sunk,z)
   dummy.rotation.set(wind*.43+(touch?(z-brush.z)*touch*3:0),rot,
    wind-(touch?(x-brush.x)*touch*3:0),'ZXY')
   dummy.rotateZ(-lean*(1+1.6*sunk))
   dummy.scale.setScalar(growth*scale)
   dummy.updateMatrix();fields[k].setMatrixAt(index,dummy.matrix)
  }
  for(const f of fields)f.instanceMatrix.needsUpdate=true
 }
 function tick(dt){
  clock+=dt
  if(!reduced&&(brush||camera.position.distanceToSquared(root.position)<170||shadowAt<Infinity))pose()
  if(clock>=shadowAt){renderer.shadowMap.needsUpdate=true;shadowAt=Infinity}
 }
 function sync(s,sky){
  night=sky?.night||0
  if(sky&&sky.index!==year){year=sky.index;dress();if(data)pose()}
  if(data===s.meadow&&data)return
  if(!Array.isArray(s.meadow?.beds)||!Array.isArray(s.meadow?.undo))s.meadow={beds:[],undo:[]}
  data=s.meadow
  data.beds=data.beds.slice(0,limit)
  data.undo=data.undo.slice(-16)
  arrange()
 }
 sync(state,game.weather?.())

 function paint(r){
  const {layer}=r
  layer.classList.add('meadow')
  painting=true;dress();pose()
  r.cleanup(()=>{painting=false;dress();pose()})
  const tray=document.createElement('div')
  tray.className='seedTray';tray.setAttribute('role','group');tray.setAttribute('aria-label','Wildflower tools')
  tray.innerHTML=varieties.map(([key,name,color],i)=>'<button type="button" data-seed="'+key+'" title="'+name+' · '+(i+1)+'"><i style="--petal:'+color+'"></i>'+name+'</button>').join('')+
   '<button type="button" class="undo" title="Undo last stroke · Ctrl Z">Undo</button>'
  layer.append(tray)
  const choices=[...tray.querySelectorAll('[data-seed]')],undo=tray.querySelector('.undo')
  const tag=layer.querySelector('small')
  const cursor=r.mesh(new T.RingGeometry(.129,.14,48),new T.MeshBasicMaterial({
   transparent:true,opacity:.84,depthWrite:false,depthTest:false,side:T.DoubleSide
  }))
  cursor.rotation.x=-PI/2;cursor.renderOrder=50;cursor.visible=false
  if(night)r.light([X+.42,1.75,Z+.5],3.8,4.4)
  let yaw=.02,pitch=.89,range=3.84,targetYaw=yaw,targetPitch=pitch,targetRange=range
  let selected=0,stroke=null,pointer=null,orbit=null,lastHit=null,previousSound=-1,hint=''
  const contacts=new Map(),desk=new T.Plane(new T.Vector3(0,1,0),0),ray=new T.Raycaster()
  const center=new T.Vector3(X,.19,Z),aim=new T.Vector3()
  function view(){
   aim.setFromSphericalCoords(range,PI*.5-pitch,yaw).add(center)
   r.view(aim,center,44,undefined,.001)
  }
  view()
  function tell(){
   tag.textContent='Upper meadow  /  '+planted+' '+(planted===1?'flower':'flowers')
   undo.disabled=!data.undo.length
  }
  function choose(k){
   if(stroke)return
   selected=k
   choices.forEach((node,i)=>node.setAttribute('aria-pressed',i===k?'true':'false'))
   cursor.material.color.set(varieties[k][2]);cursor.scale.setScalar(k===3?1.43:1)
   const touch=matchMedia('(pointer:coarse)').matches
   hint=(k===3?'Sweep to lift':'Sweep to sow')+(touch?' · Two fingers to turn or zoom':' · Right-drag to turn · Scroll to zoom')
   r.hint(hint)
  }
  choices.forEach((node,k)=>node.onclick=()=>{choose(k);node.blur()})
  tell();choose(0)

  function begin(){stroke={before:data.beds.slice(),changed:false,last:null}}
  function commit(){
   if(stroke?.changed){
    data.undo.push(stroke.before)
    if(data.undo.length>16)data.undo.shift()
    tell();r.save()
   }
   stroke=null
  }
  function rollback(){
   if(stroke?.changed){
    data.beds=stroke.before
    arrange();tell();renderer.shadowMap.needsUpdate=true
   }
   stroke=null
  }
  function rewind(){
   if(!data.undo.length||stroke)return
   data.beds=data.undo.pop();arrange();tell();r.save();r.sound('leaves',.48)
   renderer.shadowMap.needsUpdate=true
  }
  undo.onclick=()=>{rewind();undo.blur()}
  function sow(x,z){
   if(!inside(x,z))return false
   const lift=selected===3
   const radius=lift?.2:.173
   const close=([a,b])=>(x-a)**2+(z-b)**2<radius**2
   if(!lift&&data.beds.some(p=>p[2]===selected&&close(p)))return false
   const beds=data.beds.filter(p=>!close(p))
   if(lift&&beds.length===data.beds.length)return false
   if(!lift){
    if(beds.length>=limit)return false
    const seed=Math.floor(Math.random()*4294967296)
    const item=[+x.toFixed(4),+z.toFixed(4),selected,seed]
    beds.push(item)
    if(!reduced)births.set(item,clock)
   }
   data.beds=beds
   return true
  }
  function visit(p){
   brush=p&&inside(p.x,p.z)?p:null
   cursor.visible=!!brush
   if(brush)cursor.position.set(X+p.x,.008,Z+p.z)
   if(!stroke)return
   if(!brush){stroke.last=null;return}
   const start=stroke.last||p,dx=p.x-start.x,dz=p.z-start.z,d=hypot(dx,dz)
   const spacing=selected===3?.081:.212
   let changed=false
   if(!stroke.last){stroke.last=p;changed=sow(p.x,p.z)}
   for(let step=spacing;step<=d;step+=spacing){
    const x=start.x+dx*step/d,z=start.z+dz*step/d
    stroke.last={x,z};changed=sow(x,z)||changed
   }
   if(!changed)return
   stroke.changed=true
   arrange();tell()
   if(clock-previousSound>.087){
    r.sound(selected===3?'root':'soil',.48,{pan:clamp(p.x/A,-.9,.9)})
    previousSound=clock
   }
  }
  function hit(e){
   ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},camera)
   const at=ray.ray.intersectPlane(desk,new T.Vector3())
   lastHit=at?{x:at.x-X,z:at.z-Z}:null
   visit(lastHit)
  }
  function listen(on,event,fn,opts){
   on.addEventListener(event,fn,opts)
   r.cleanup(()=>on.removeEventListener(event,fn,opts))
  }
  function pair(){
   const [a,b=a]=contacts.values()
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:hypot(a.x-b.x,a.y-b.y)}
  }
  listen(layer,'contextmenu',e=>e.preventDefault())
  listen(layer,'wheel',e=>{
   e.preventDefault()
   if(!stroke)targetRange=clamp(targetRange*Math.exp(e.deltaY*(e.deltaMode?.034:.001)),1.92,5.16)
  },{passive:false})
  listen(layer,'pointerdown',e=>{
   if(e.target.closest('button')||contacts.size>=2||stroke&&pointer===null)return
   e.preventDefault();layer.setPointerCapture(e.pointerId)
   contacts.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(e.button===2||contacts.size===2){
    // A second finger turns the whole gesture into camera movement.
    // Keep the orbit active until both fingers have lifted.
    rollback();pointer=null;orbit=pair()
    visit(null);layer.classList.add('held')
    return
   }
   pointer=e.pointerId
   if(e.pointerType!=='touch')begin()
   hit(e)
  })
  listen(layer,'pointermove',e=>{
   if(!contacts.has(e.pointerId)){
    if(!contacts.size) e.target.closest('button')?visit(null):hit(e)
    return
   }
   if(!orbit&&!stroke&&e.pointerType==='touch'){
    const origin=contacts.get(e.pointerId)
    if(hypot(e.clientX-origin.x,e.clientY-origin.y)<8)return
   }
   contacts.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(orbit){
    const p=pair()
    targetYaw-=(p.x-orbit.x)*.007
    targetPitch=clamp(targetPitch+(p.y-orbit.y)*.005,.56,1.4)
    if(orbit.d&&p.d)targetRange=clamp(targetRange*orbit.d/p.d,1.92,5.16)
    orbit=p
   }else if(pointer===e.pointerId){
    if(!stroke){begin();visit(lastHit)}
    hit(e)
   }
  })
  function release(e){
   if(!contacts.delete(e.pointerId))return
   if(e.pointerId===pointer){
    if(e.type==='pointerup'){
     if(!stroke)begin()
     hit(e)
     commit()
    }else rollback()
    pointer=null
   }
   if(contacts.size)orbit=pair()
   else{orbit=null;layer.classList.remove('held')}
   if(e.pointerType==='touch')visit(null)
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(layer,type,release)
  listen(layer,'pointerleave',()=>{if(!contacts.size)visit(null)})
  listen(window,'keydown',e=>{
   if(e.code==='KeyZ'&&(e.ctrlKey||e.metaKey)){e.preventDefault();if(!e.repeat)rewind();return}
   if(e.ctrlKey||e.metaKey||e.altKey||contacts.size)return
   if(/^Digit[1-4]$/.test(e.code))choose(+e.code.at(-1)-1)
   if(e.code.startsWith('Arrow')){
    e.preventDefault()
    const x=.075*((e.code==='ArrowRight')-(e.code==='ArrowLeft'))
    const z=.075*((e.code==='ArrowDown')-(e.code==='ArrowUp'))
    const next={x:(brush?.x||0)+x*cos(yaw)+z*sin(yaw),z:(brush?.z||0)+z*cos(yaw)-x*sin(yaw)}
    if(inside(next.x,next.z))visit(next)
   }
   if(e.code==='Space'&&!e.repeat&&!stroke&&e.target.tagName!=='BUTTON'){
    e.preventDefault();begin();visit(brush||{x:0,z:0})
   }
  })
  listen(window,'keyup',e=>{if(e.code==='Space'&&pointer===null)commit()})
  function stop(){
   commit();pointer=null;orbit=null;contacts.clear();visit(null);layer.classList.remove('held')
  }
  listen(window,'blur',stop);r.cleanup(stop)
  r.update((_,dt)=>{
   if(stroke)return
   if(Math.abs(targetYaw-yaw)+Math.abs(targetPitch-pitch)+Math.abs(targetRange-range)<.0001)return
   const f=reduced?1:1-Math.exp(-dt*18)
   yaw+=(targetYaw-yaw)*f;pitch+=(targetPitch-pitch)*f;range+=(targetRange-range)*f
   view();visit(null)
  })
  r.detailStatus=()=>({
   ready:true,mode:'paint',hint,
   plants:planted,clusters:data.beds.length,undo:data.undo.length,seed:varieties[selected][0],
   yaw,pitch,range,brush,
   samples:[[-.92,0],[0,0],[.92,0],[-.58,-.46],[.58,-.46],[0,.44]].map(([u,v])=>{
    const p=new T.Vector3(X+u,0,Z+v).project(camera)
    return {x:Math.round((p.x+1)*innerWidth/2),y:Math.round((1-p.y)*innerHeight/2),u,v}
   })
  })
 }
 return {sync,tick,paint}
}
