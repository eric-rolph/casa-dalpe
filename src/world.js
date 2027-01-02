import {air as aloft,shelter} from './haze.js'
import {barred} from './leaves.js'
import {restoreTint} from './oldStone.js'
import {caller as arriving} from './life.js'
import {conserva} from './conserva.js'
import {washstand} from './basin.js'
import {micio} from './micio.js'
import {homestead} from './orto.js'
import {cairns} from './waymarks.js'
import {valley} from './valley.js'
import {setupWater} from './utilities.js'
import {exposure} from './exposure.js'
import {firewood} from './firewood.js'
import {wedges} from './masonry.js'
import {groundContacts} from './contacts.js'
import {guests} from './neighbors.js'
import * as T from 'three'
import {landscape,ground,trail,lying} from './landscape.js'
import {house,weave} from './houses.js'
import {rackLayout} from './loft.js'
import {camp} from './camp.js'
import {climate,kinds,visitor} from './life.js'
import {daylight} from './hours.js'
import {vault} from './vault.js'
import {downpour} from './downpour.js'
export {ground,trail}
const clamp=T.MathUtils.clamp,V=T.Vector3,C=T.Color
export const cabins=[{id:'A',x:-3,z:0,y:0,angle:.79},{id:'B',x:-15,z:-8,y:0,angle:-.22}]
export const coords=(h,u,w)=>[h.x+u*Math.cos(h.angle)+w*Math.sin(h.angle),h.z+w*Math.cos(h.angle)-u*Math.sin(h.angle)]
export function world(canvas,state,{clearTable=false}={}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.043,240)
 camera.rotation.order='YXZ'
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.info.autoReset=false
 const sun=new T.DirectionalLight(0xffdb99,2.9),skyFill=new T.HemisphereLight(0xfff5ed,0xc89978,1.45)
 sun.target.position.set(-3,0,2);sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);Object.assign(sun.shadow.camera,{left:-39,right:25,top:28,bottom:-36,near:1,far:132});sun.shadow.normalBias=.025;sun.shadow.bias=-.00017;sun.shadow.radius=2
 scene.add(sun,sun.target,skyFill);scene.fog=new T.FogExp2(0xffdfba,.016)
 const solids=[],spots=[],thickets=[]
 // Index static shapes in two-metre cells once. Keep the actual object
 // references so dismantled scaffolds stop blocking the path immediately.
 const walls=new Map(),trees=new Map(),empty=[]
 // Things on wheels answer for themselves.
 const obstacles=[]
 const cell=n=>Math.floor(n*.5)
 function put(bins,rect,x1,z1,x2,z2,pad){
   for(let i=cell(x1-pad);i<=cell(x2+pad);i++)for(let j=cell(z1-pad);j<=cell(z2+pad);j++){
    const key=i+j*256
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(rect)
   }
 }
 function block(x1,z1,x2,z2,h,owner){
   const rect=[Math.min(x1,x2),Math.min(z1,z2),Math.max(x1,x2),Math.max(z1,z2),h,owner]
   solids.push(rect)
   if(!h)return put(walls,rect,rect[0],rect[1],rect[2],rect[3],.4)
   const [x,z]=coords(h,(x1+x2)/2,(z1+z2)/2)
   const c=Math.abs(Math.cos(h.angle)),s=Math.abs(Math.sin(h.angle))
   const u=Math.abs(x1-x2)/2,w=Math.abs(z1-z2)/2
   const dx=c*u+s*w,dz=s*u+c*w
   put(walls,rect,x-dx,z-dz,x+dx,z+dz,.4)
 }
 function blocked(x,z,rad=.245){
   if(x<-30||x>10.42||z<-9.36||z>35)return true
   const near=rad>.4?solids:walls.get(cell(x)+cell(z)*256)||empty
   for(let i=0;i<near.length;i++){
    const rect=near[i],h=rect[4],owner=rect[5]
    const x1=rect[0],z1=rect[1],x2=rect[2],z2=rect[3]
    if(owner&&!owner.visible)continue
    let u=x,w=z
    if(h){const c=Math.cos(h.angle),s=Math.sin(h.angle);u=(x-h.x)*c-(z-h.z)*s;w=(x-h.x)*s+(z-h.z)*c}
    if(u<x1-rad||u>x2+rad||w<z1-rad||w>z2+rad)continue
    if((u-clamp(u,x1,x2))**2+(w-clamp(w,z1,z2))**2<rad**2)return true
   }
   for(const fn of obstacles)if(fn(x,z,rad))return true
   return barred(x,z,rad)
 }
 function spot(id,x,y,z,label,verb){spots.push({id,pos:new V(x,y,z),label,verb})}
 const basketCenter=new T.Vector3(0,-999,0)
 const wild=landscape({scene,basketCenter,block(a,b,c,d){
   block(a,b,c,d)
   if(Math.abs(c-a-(d-b))<.0001&&(b>16||a< -19))thickets.push([(a+c)*.5,(b+d)*.5,(c-a)*.5])
 }})
 for(const tree of thickets){
   const [x,z,r]=tree
   put(trees,tree,x,z,x,z,r+1)
 }
 function crowded(x,z,margin){
   if(z<14&&x>-17)return false
   const near=margin>1?thickets:trees.get(cell(x)+cell(z)*256)||empty
   for(const t of near)if((t[0]-x)**2+(t[1]-z)**2<(t[2]+margin)**2)return true
   return false
 }
 cairns({scene,block})
 const horizon=valley(scene)
 const contacts=groundContacts(scene)
 let causeway
 scene.traverse(o=>{if(o.userData.runs)causeway=o})
 const houses=cabins.map(h=>{
   const place=(kind,u,y,w,label,verb)=>{let [x,z]=coords(h,u,w);spot(h.id+kind,x,y,z,label,verb)}
   place('wall',-1.46,1.11,3.04,'Stonework','Point the wall')
   place('roof',-.12,4.19,3.45,'Schist roof','Fit a course')
   place('beam',-3.08,2.32,4.28,'Timber frame','Set a beam')
   place('gutter',2.87,3.14,3.64,'Larch gutter','Carve the channel')
   place('home',1.36,1.23,-.88,'Cabin joinery','Work on the interior')
   place('sketch',1.85,1.048,-1.88,'My notebook','Draw a plan');place('fire',-2.88,.82,-1.27,'Hearth','Tend the stove')
   place('entry',.05,1.36,2.82,h.id=='A'?'Casa del Sole':'Casa del Faggio','Inspect the cabin')
   return house({...h,scene,state,block:(a,b,c,d,owner)=>block(a,b,c,d,h,owner)})
 })
 // A workday can end between any two stones. The preview and the final
 // roof share positions and materials, including their snow shader.
 const arrangeHerbs=rackLayout(scene)
 const partial=cabins.map(({id})=>{
   const source=scene.getObjectByName(id+'roof/schist'),overlay=new T.Group()
   overlay.name='Inlaid '+id;source.parent.add(overlay)
   const tint=restoreTint(source)
  const geo=new T.BufferGeometry(),indices=[]
   for(const [name,attr] of Object.entries(source.geometry.attributes))geo.setAttribute(name,attr)
   const m=new T.Mesh(geo,source.material)
   m.castShadow=m.receiveShadow=true;overlay.add(m)
   return ()=>{
    tint(state.reuse?.[id+'roof']||[])
    const key=id+'roof',n=state.build[key],start=source.userData.courses[n]
    indices.length=0
    if(n<8)for(const stone of state.slates?.[key]||[]){
     const first=stone*150+start,end=source.userData.courses[n+1]??source.geometry.attributes.position.count
     if(first>=start&&first+150<=end)for(let i=0;i<150;i++)indices.push(first+i)
    }
    if(indices.length)geo.setIndex(indices)
    m.visible=!!indices.length
   }
 })
 const stonework=wedges(scene)
 const woodlot=firewood({scene,block,spot,ground})
 const props={clearTable}
 const campUpdate=camp({scene,block,ground,trail,spot,props})
 const places=homestead({scene,block,spot})
 const utilities={visible:true}
 const yardBlock=(a,b,c,d)=>block(a,b,c,d,null,utilities)
 const sink=washstand({scene,block:yardBlock,spot}),shelf=conserva({scene})
 const cat=micio({scene,block:yardBlock,spot})
 const preserves=scene.getObjectByName('La dispensa · spring preserves')
 const sketch=new T.Mesh(new T.PlaneGeometry(.894,.477),new T.MeshStandardMaterial({color:0xffecc8,side:T.DoubleSide}))
 sketch.position.set(-1.36,2.68,-2.333);sketch.visible=false;scene.getObjectByName('Baita B').add(sketch)
 function hang(url){
  sketch.visible=!!url;sketch.material.map?.dispose()
  if(!url)return
  const img=new Image()
  img.onload=()=>{const tx=new T.Texture(img);tx.colorSpace=T.SRGBColorSpace;tx.needsUpdate=true;sketch.material.map=tx;sketch.material.needsUpdate=true}
  img.src=url
 }
 const lost=new T.Group();scene.getObjectByName('Baita A').add(lost)
 function cast(g,x,y){const a=new T.Mesh(g,new T.MeshStandardMaterial({color:0xe6b052,metalness:.19,roughness:.42}));a.position.set(x,y,0);lost.add(a)}
 cast(new T.TorusGeometry(.039,.009,8,19),0,.041);cast(new T.BoxGeometry(.018,.155,.02),0,-.064);cast(new T.BoxGeometry(.044,.021,.021),.02,-.125);cast(new T.BoxGeometry(.046,.017,.021),.02,-.088)
 cast(new T.CylinderGeometry(.017,.017,.22,10).rotateX(1.571),0,.067);lost.position.set(1.246,1.54,2.37)

 const weathered=exposure(scene,cabins)
 const seated=guests(scene);spot('guest',5.55,1.055,6.67,'A caller','Sit together')
 const dome=vault(scene),light=daylight(),storm=downpour({scene,cabins,coords})
 const roofed=i=>!state.farm||state.farm.base[i?'B':'A']>=8
 cabins.forEach((h,i)=>aloft.casaRooms.value.set([h.x,h.z,Math.cos(h.angle),Math.sin(h.angle)],i*4))
 const water=setupWater(props,scene)
 const radius=256,cv=document.createElement('canvas');cv.width=cv.height=radius;const ctx=cv.getContext('2d')
 const haze=ctx.createRadialGradient(128,128,0,128,128,128);haze.addColorStop(0,'#ffffffff');haze.addColorStop(.34,'#ffffff8c');haze.addColorStop(.7,'#ffffff27');haze.addColorStop(1,'#ffffff00');ctx.fillStyle=haze;ctx.fillRect(0,0,256,256)
 const puff=new T.CanvasTexture(cv),clouds=[]
 // Light round a lamp has to end nowhere. The mist's falloff left a ring on the dark wood.
 const shine=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d'),g=q.createRadialGradient(128,128,0,128,128,128);for(let i=0;i<=24;i++){const r=i/24;g.addColorStop(r,'rgba(255,255,255,'+(.96*(1-r*r)**3).toFixed(4)+')')}q.fillStyle=g;q.fillRect(0,0,256,256);return new T.CanvasTexture(c)})()
 function cloud(x,y,z,w,h,type,offset){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:puff,depthWrite:false,transparent:true,fog:false,color:0xffebd6}))
  sprite.position.set(x,y,z);sprite.scale.set(w,h,1);scene.add(sprite);clouds.push({sprite,x,y,z,type,offset})
 }
 for(let i=0;i<42;i++){const a=i*2.4;cloud(Math.sin(a)*(35+i%25),.5+Math.cos(i*3)*3,Math.cos(a)*(38+i%19),30+i%22,6+i%6,0,i)}
 for(const [x,y,z] of [[2.32,2.64,2.74],[2.52,1.27,3.1]])for(let i=0;i<10;i++)cloud(x,y,z,.3,.3,x<2.5?1:2,i*.1)
 for(const [x,y,z,w] of [[6,1.23,2.65,2.96],[4.8,.85,1.25,1.1],[6.98,.32,2.67,.93],[5.9,1.045,5.73,.54],[2.72,.55,3.55,.77]]){
   cloud(x,y,z,w,w,3,0);const m=clouds.at(-1).sprite.material;m.map=shine;m.blending=T.AdditiveBlending;m.color.set(0xff9f38)
 }
 props.halos=clouds.filter(o=>o.type).map(o=>o.sprite)
 const leaf=new T.InstancedMesh(new T.ShapeGeometry(new T.Shape([new T.Vector2(0,.049),new T.Vector2(-.024,.011),new T.Vector2(-.014,-.024),new T.Vector2(0,-.048),new T.Vector2(.023,-.015),new T.Vector2(.017,.022)])),new T.MeshStandardMaterial({color:0xffb83d,side:T.DoubleSide}),180);leaf.frustumCulled=false;leaf.userData.soft=true;scene.add(leaf);const lh=new T.Object3D()
 // Living golden fireflies at dusk/night and sunlit pollen dust in daylight (1 draw call, zero new shaders)
 const moteCount=48,moteSeeds=[],motePos=new Float32Array(moteCount*3),moteCol=new Float32Array(moteCount*3)
 {let ms=7193;const mr=()=>((ms=Math.imul(ms,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<moteCount;i++){
   const x=-18+mr()*28,z=-6+mr()*26,y=ground(x,z)+.45+mr()*1.95
   moteSeeds.push({x,y,z,phase:mr()*6.283,speed:.45+mr()*.65,blink:1.5+mr()*1.4})
   motePos[i*3]=x;motePos[i*3+1]=y;motePos[i*3+2]=z
  }
 }
 const moteGeo=new T.BufferGeometry()
 moteGeo.setAttribute('position',new T.BufferAttribute(motePos,3))
 moteGeo.setAttribute('color',new T.BufferAttribute(moteCol,3))
 const moteMat=new T.PointsMaterial({map:shine,size:.24,vertexColors:true,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true})
 const motes=new T.Points(moteGeo,moteMat)
 motes.frustumCulled=false;motes.userData.soft=true;motes.userData.solid=false;scene.add(motes)
 const candles=[];scene.traverse(o=>{if(o.isPointLight&&o.power<6)candles.push(o)})
 // Keep the number of point lights stable. Changing it while picking
 // up a tool would recompile every lit material in the landscape.
 const workLights=Array.from({length:2},()=>{
  const lamp=new T.PointLight(0xffdda8,0,3)
  scene.add(lamp)
  return lamp
 })
 let sky,night=0,season=0,snow=0,prev='',air=0,clay=false
 function preview(h,k,n){
   if(k==='wall')stonework(h,n)
   houses[h==='A'?0:1](Object.fromEntries(kinds.map(name=>[name,(k===name?n:state.build[h+name])/8])),snow,night)
   renderer.shadowMap.needsUpdate=true
 }
 // One light for the hour, the season and the weather. The sun, the vault, the
 // haze and the painted valley all take it from the same table.
 const bounds=[];for(let x=-31;x<=11;x+=3)for(let z=-11;z<=36;z+=3){const y=ground(x,z);bounds.push(new V(x,y,z));if(z<14&&x>-22)bounds.push(new V(x,y+7,z))}
 const across=new V(),upward=new V(),spare=new V()
 // Lightweight procedural PMREM environment so metals reflect sky and sun at every hour.
 let pmrem=null,envRT=null,envMat=null,envScene=null
 if(typeof T.PMREMGenerator==='function'&&typeof renderer.getActiveCubeFace==='function'){
  try{
   pmrem=new T.PMREMGenerator(renderer);pmrem.compileEquirectangularShader?.()
   envMat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{uSky:{value:new C()},uHaze:{value:new C()},uGround:{value:new C()},uSun:{value:new C()},uTo:{value:new V(0,1,0)}},
    vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 uSky,uHaze,uGround,uSun,uTo;varying vec3 vD;
     void main(){
      vec3 d=normalize(vD);float h=clamp(d.y,0.,1.);
      vec3 c=d.y>=0.?mix(uHaze,uSky,pow(h,.6)):mix(uHaze,uGround,smoothstep(0.,-.35,d.y));
      float s=max(0.,dot(d,normalize(uTo)));
      c+=uSun*(pow(s,10.)*.45+pow(s,96.)*2.4);
      gl_FragColor=vec4(c,1.);
     }`
   })
   envScene=new T.Scene()
   envScene.add(new T.Mesh(new T.SphereGeometry(4,16,12),envMat))
  }catch{pmrem=null}
 }
 function updateEnv(L){
  if(!pmrem||!envMat||clay)return
  const u=envMat.uniforms
  u.uSky.value.setRGB(L.sky.r**2.2,L.sky.g**2.2,L.sky.b**2.2).multiplyScalar(Math.max(.18,L.open))
  u.uHaze.value.setRGB(L.haze.r**2.2,L.haze.g**2.2,L.haze.b**2.2).multiplyScalar(Math.max(.15,L.open*.9))
  u.uGround.value.setRGB(L.ground.r**2.2,L.ground.g**2.2,L.ground.b**2.2).multiplyScalar(Math.max(.12,L.open*.6))
  u.uSun.value.setRGB(L.sun.r**2.2,L.sun.g**2.2,L.sun.b**2.2).multiplyScalar(Math.min(1.5,L.power*.35*(1-L.cover*.7)))
  u.uTo.value.copy(L.to)
  const nextRT=pmrem.fromScene(envScene,.04)
  if(envRT)envRT.dispose()
  envRT=nextRT
  scene.environment=envRT.texture
  if('environmentIntensity' in scene)scene.environmentIntensity=.55
 }
 function illuminate(){
  const L=light.read(sky);dome.userData.set(L,sky)
  const out=(to,c)=>to.setRGB(c.r**2.2,c.g**2.2,c.b**2.2)
  out(scene.fog.color,L.haze);scene.fog.density=L.density
  const m=aloft.airMist.value,g=aloft.airSun.value,q=aloft.airHalo.value
  m[0]=-1;m[1]=1/6;m[2]=L.bank
  g[0]=L.to.x;g[1]=L.to.y;g[2]=L.to.z;g[3]=L.glow*(1-L.cover)
  q[0]=L.halo.r**2.2;q[1]=L.halo.g**2.2;q[2]=L.halo.b**2.2
  out(sun.color,L.sun);sun.intensity=L.power
  out(skyFill.color,L.sky);out(skyFill.groundColor,L.ground);skyFill.intensity=L.open
  sun.position.copy(sun.target.position).addScaledVector(L.to,72)
  // The shadow picture is laid close around the walked ground as this sun sees it.
  across.set(0,1,0).cross(L.to).normalize();upward.crossVectors(L.to,across)
  let x0=99,x1=-99,y0=99,y1=-99
  for(const p of bounds){spare.copy(p).sub(sun.target.position);const u=spare.dot(across),v=spare.dot(upward);x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}
  const eye=sun.shadow.camera;eye.left=x0-.5;eye.right=x1+.5;eye.bottom=y0-.5;eye.top=y1+.5;eye.updateProjectionMatrix()
  updateEnv(L)
 }
 function apply(){
  sky=climate(state);let next=JSON.stringify([sky,state.farm,state.build,state.runoff,state.aligned,state.cleared,state.harvest,state.fire,state.served,state.dish,state.water,state.visits,state.brassKey,state.patch,state.lastBasket,state.usedBasket,state.tray,state.feast,state.supper,state.wood,state.gravel,state.slates,state.reuse,state.covers,state.dryOrder,state.beds,state.basinFitted,state.basinSeated,state.basinCrop,state.pets,state.jars,state.bowlsDay])
  if(prev==next)return
  const farm=state.farm
  if(farm){
    const open=farm.cargo>=3
    utilities.visible=sink.base.visible=cat.root.visible=preserves.visible=open
    if(causeway)causeway.userData.runs(farm)
    contacts(farm)
  }
  prev=next;arrangeHerbs(state);partial.forEach(fn=>fn());weathered(sky,state.patch?.prepared||!!state.lastBasket);night=sky.night;season=sky.season;snow=sky.snow;air=sky.rain?.89:sky.fog?.83:sky.flakes?.67:.02
  illuminate()
  houses.forEach((fn,i)=>fn(Object.fromEntries(kinds.map(k=>[k,state.build[cabins[i].id+k]/8])),snow,night))
  for(const {id} of cabins){
    stonework(id,state.build[id+'wall'])
    const name=id==='A'?'madder':'bracken'
    const cover=scene.getObjectByName(id+'home/'+name)
    cover.material.map=weave(state.covers?.[id]||name)
   }
   places.update(state,sky);sink.update(state);shelf.update(state);cat.update(state);lost.visible=!!state.brassKey;campUpdate(state,night,snow);woodlot.apply(state)
  renderer.shadowMap.needsUpdate=true
 }
 // Depth-dependent contact shading and a subtle photographic shoulder.
 const target=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(2,2),samples:4})
 const finalScene=new T.Scene(), ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const finish=new T.ShaderMaterial({
  uniforms:{frame:{value:target.texture},dep:{value:target.depthTexture},pixel:{value:new T.Vector2()},plain:{value:0}},
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 st;uniform sampler2D frame,dep;uniform vec2 pixel;uniform float plain;
   float z(vec2 p){return 10.32/(240.-texture2D(dep,p).x*239.957);}
   void main(){
    vec3 c=texture2D(frame,st).rgb;
    float dist=z(st),occ=0.;
    if(dist<34.){
     float ra=clamp(.12/dist,.002,.039);
     // Two neighbours take turns on the spiral and share what they find, and
     // its far end counts for nothing. Seven steps alone drew the outline of a
     // ball seven times on the snow around it.
     float odd=mod(floor(gl_FragCoord.x),2.),spin=odd*.5;
     for(int i=0;i<7;i++){
       float ang=(float(i)+spin)*2.4,far=(float(i)+spin)/7.;
       vec2 off=vec2(cos(ang)*pixel.x/pixel.y,sin(ang))*ra*(.1+1.35*far);
       float a=dist-z(st+off), b=dist-z(st-off);
       occ+=1.5*(1.-far*far)*max(0.,smoothstep(.004,.094,a)*exp(-abs(a)*1.92)+smoothstep(.004,.094,b)*exp(-abs(b)*1.92)-smoothstep(.001,.13,abs(a-b))*.62);
     }
     occ-=(odd-.5)*dFdx(occ);
    }
    c*=clamp(1.-occ*.099,.46,1.);
    vec3 glow=vec3(0.);
    for(int i=0;i<8;i++){
      float f=float(i)*2.4;vec2 o=vec2(cos(f),sin(f))*pixel*(2.+float(i)*1.45);
      glow+=max(vec3(0.),texture2D(frame,st+o).rgb-.81)*.029;
    }
    c+=glow;
    float vign=dot(st-.5,st-.5);
    c=c*(1.-vign*.33);
    c=min(c,vec3(.66))+max(c-.66,0.)/(1.+max(c-.66,0.)*2.87);
    c=pow(c,vec3(.455));float lum=dot(c,vec3(.22,.68,.1));
    c=mix(vec3(lum),c,1.025);c=(c-.4)*1.10+.4;
    c+=vec3(.011,.024,.037)*(1.-smoothstep(.04,.47,lum));
    c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)*.013;
    gl_FragColor=vec4(c,1.);
   }`
 })
 finalScene.add(new T.Mesh(new T.PlaneGeometry(2,2),finish))
 const gray=new T.MeshStandardMaterial({color:0xaaaaaa,side:T.DoubleSide})
 function setClayMode(active){scene.traverse(o=>{if(o.isPointLight||o.material?.userData?.contact)o.visible=!active});scene.fog=new T.FogExp2(0xffdfb8,active?0:.016);
   clay=active;wild.clay?.(active);scene.overrideMaterial=active?gray:null;dome.visible=!active;scene.background=active?new C(0xaaaeb0):null
   if(active){scene.environment=null;sun.color.set(0xffffff);skyFill.color.set(0xffffff);skyFill.groundColor.set(0xbebebe);aloft.airMist.value[2]=0}
   else{prev='';apply()}renderer.shadowMap.needsUpdate=true
 }
 function resize(scale=1){target.samples=scale<.9?0:4;
  const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio,1.55,2050/w)*scale
  renderer.setPixelRatio(r);renderer.setSize(w,h,false);target.setSize(Math.floor(w*r),Math.floor(h*r));finish.uniforms.pixel.value.set(1/(w*r),1/(h*r));camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 // Hand every shader to the driver at once, before the first frame needs one.
 // Asked for one by one while drawing, they wait in line behind each other. What
 // nobody can see yet follows in small portions behind the first picture.
 const unseen=[],pending=[]
 function handOver(things,finish=false){
  const known=new Set(renderer.info.programs)
  renderer.setRenderTarget(target);renderer.compile({traverse:f=>things.forEach(f),traverseVisible(){}},camera,scene);renderer.setRenderTarget(null)
  if(finish)renderer.compile(finalScene,ortho)
  for(const p of renderer.info.programs)if(!known.has(p))pending.push(p)
  renderer.getContext().flush()
 }
 // Every question waits for the driver, so only the first unfinished one is asked.
 const compiled=(list=pending)=>{while(list.length&&list[0].isReady())list.shift();return !list.length}
 function onStage(but=[]){const seen=new Set(),look=o=>{if(!o.visible||but.includes(o))return;seen.add(o);o.children.forEach(look)};look(scene);return seen}
 function warm(){
  const seen=onStage();handOver(seen);unseen.length=0;scene.traverse(o=>{if(o.material&&!seen.has(o))unseen.push(o)})
  const end=performance.now()+25000
  return new Promise(done=>{const look=()=>compiled()||performance.now()>end?done():setTimeout(look,40);look()})
 }
 // The rooms still get their finishes while the things in them are being made.
 const ahead=()=>handOver(onStage(cabins.map(h=>scene.getObjectByName('Baita '+h.id))),true)
 // The title stands before everything is made. What came since then has no
 // finish yet and stays out of the picture. It is handed over piece by piece.
 const early=new Set(),given=new Set(),first=[]
 function begin(){
  const n=early.size?pending.length:0
  if(!early.size)scene.traverse(o=>early.add(o))
  next(early);first.push(...pending.slice(n))
 }
 function next(only){
  const news=[]
  scene.traverseVisible(o=>{
   if(!o.material||given.has(o)||only&&!only.has(o))return
   given.add(o);news.push(o)
  })
  if(news.length)handOver(news)
 }
 function glimpse(absent){
  // For what is still to be made no snow has fallen yet.
  const out=absent.filter(o=>o.visible),deep=lying.value;for(const o of out)o.visible=false
  scene.traverse(o=>{if(o.visible&&o.material&&!early.has(o)){o.visible=false;out.push(o)}})
  renderer.shadowMap.needsUpdate=true;render(0);for(const o of out)o.visible=true
  lying.value=deep
  renderer.shadowMap.needsUpdate=true
 }
 let turn=0
 const there=o=>{while(o.parent)o=o.parent;return o===scene}
 function follow(){if(unseen.length&&!(turn=(turn+1)%6)&&compiled())handOver(unseen.splice(0,24).filter(there))}
 function render(t,foreground){
  places.tick(t);sink.tick(t);shelf.tick(t);cat.tick(t);water(state,t)
  const f=state.farm
  const caller=props.tableInUse||f?.heat<2?-1:props.sharing??(arriving(state)>=0?arriving(state)%3:state.sharedDay===state.day?state.sharedWith:-1)
  props.visitorAtTable=seated(caller,t)
  wild(season,snow,t,sky.rain);horizon?.(sky,t,clay,light);shelter(cabins,roofed,camera.position);dome.position.copy(camera.position);dome.userData.tick(t)
  for(const {sprite:s,x,y,z,type,offset:i} of clouds){
   s.visible=!clay&&(!f||!type||(type<3||x<3?f.heat>=2:x===5.9?f.cargo>=3:f.camp>=3))
   if(!type){s.position.set(x+Math.sin(t*.031+i)*8,y+Math.sin(t*.12+i)*.4,z);s.material.opacity=(.184+air*.2)*(1-night*.71)*Math.max(0,Math.min(1,(y-ground(x,z)+2)/5));s.material.color.copy(scene.fog.color)}
   else if(type<3){
    let a=(i+t*(type==1?.17:.41))%1,r=(type==1?.29:.12)*(1+3*a)
    s.material.opacity=.29*(1-a);s.scale.set(r,r*1.33,1);s.position.set(x+(Math.sin(t*.4+a)+1.2)*a*a*(type==1?.88:.14),y+a*(type==1?2:.73),z+.12*a)
   }else{s.material.opacity=.29+night*.2+Math.sin(t*6+x)*.021}
   // Lamps are carried about and the range can be damped down.
   s.userData.tend?.(s,t)
  }
  storm.tick(t,sky,camera,light,f,innerHeight);if(clay)storm.mesh.visible=false
  leaf.visible=!clay&&sky.index===0&&Math.hypot(camera.position.x-6,camera.position.z-1)>2.54&&cabins.every(h=>Math.hypot(camera.position.x-h.x,camera.position.z-h.z)>4.83)
  if(leaf.visible)for(let i=0;i<180;i++){
    lh.position.set((i*13.22+t*.49)%40-24+Math.sin(t+i),11-((i*.83+t*.39)%12),(i*3.51)%35-9+Math.cos(t+i))
    // Wind carries the colours past the worksite without hiding the tool.
    lh.scale.setScalar(Math.max(.0001,T.MathUtils.smoothstep(lh.position.distanceTo(camera.position),1.5,3.7)))
    lh.rotation.set(t*.82+i,t*.56+i*.12,i+t);lh.updateMatrix();leaf.setMatrixAt(i,lh.matrix)
  }leaf.instanceMatrix.needsUpdate=true
  const isFirefly=night>.2&&sky.index!==1
  motes.visible=!clay&&!sky.rain&&!sky.flakes&&(isFirefly||night<=.2)
  if(motes.visible){
   moteMat.opacity=isFirefly?.92:.28
   moteMat.size=isFirefly?.28:.14
   const pAttr=moteGeo.attributes.position,cAttr=moteGeo.attributes.color
   for(let i=0;i<moteCount;i++){
    const m=moteSeeds[i]
    pAttr.setXYZ(i,
     m.x+Math.sin(t*m.speed+m.phase)*.85,
     m.y+Math.sin(t*m.speed*.7+m.phase*1.3)*.32,
     m.z+Math.cos(t*m.speed*.8+m.phase)*.85
    )
    if(isFirefly){
     const p=Math.pow(.5+.5*Math.sin(t*m.blink+i*2.3),3)
     cAttr.setXYZ(i,p*1.0,p*.78,p*.28)
    }else{
     const p=.55+.45*Math.sin(t*.9+m.phase)
     cAttr.setXYZ(i,p*1.0,p*.95,p*.78)
    }
   }
   pAttr.needsUpdate=true;cAttr.needsUpdate=true
  }
  for(const [i,l] of candles.entries()) {
    if(!l.userData.normal||l.userData.last!==l.intensity)l.userData.normal=l.intensity
    l.intensity=l.userData.normal*(1.+.047*Math.sin(7*t+i)+.021*Math.sin(19*t+i*.8))
    l.userData.last=l.intensity
  }
  renderer.info.reset();renderer.setRenderTarget(target);renderer.render(scene,camera)
  foreground?.(renderer,camera,sun,skyFill,clay?gray:null)
  renderer.setRenderTarget(null);renderer.render(finalScene,ortho);follow()
 }
 apply();resize()
 return {state,dress:weathered.dress,obstacles,places,washstand:sink,conserva:shelf,micio:cat,block,weather:()=>sky,workLights,basketCenter,crowded,props,preview,woodlot,scene,spots,blocked,hang,apply,resize,camera,ahead,begin,next,glimpse,sight:()=>compiled(first),warm,render,setClayMode,renderer,solids}
}
