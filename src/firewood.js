import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {icon} from './ui.js'

const {PI,sin,cos}=Math, tau=2*PI
const v=(...p)=>new T.Vector3(...p)
const sat=t=>Math.min(1,Math.max(0,t))
const ease=t=>t*t*(3-2*t)

// One atlas keeps the bark, fresh cuts and sawn faces in the same draw call.
function timber(rand){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,1024,1024)
 for(const bark of [true,false]){
  ctx.save();ctx.translate(0,bark?0:512);ctx.beginPath();ctx.rect(0,0,512,512);ctx.clip()
  ctx.fillStyle=bark?'#754633':'#ecbd82';ctx.fillRect(0,0,512,512)
  for(let i=0;i<2200;i++){
   let x=rand()*512,y=rand()*700-180,w=bark?rand()**4*13+1:rand()*2.5
   ctx.strokeStyle=rand()>.46?(bark?'#24150e78':'#892d163d'):(bark?'#d9a3704c':'#fff3be71')
   ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y)
   let d=rand()*(bark?162:486)
   for(let j=1;j<=7;j++){
    x+=bark?rand()*7-3.5:rand()*2-1
    ctx.lineTo(x,y+d*j/7)
   }
   ctx.stroke()
  }
  ctx.restore()
 }
 ctx.save();ctx.translate(768,256);ctx.fillStyle='#653721';ctx.fillRect(-256,-256,512,512)
 ctx.fillStyle='#ffd494';ctx.beginPath();ctx.arc(0,0,231,0,tau);ctx.fill()
 ctx.clip()
 for(let i=267;i>0;i-=2+rand()*6){
  ctx.beginPath()
  for(let j=0;j<=100;j++){
   const a=j*tau/100,r=i*(1+.016*sin(7*a)+.026*cos(3*a))+.5*rand()
   ctx.lineTo(r*cos(a)-17,r*sin(a)+8)
  }
  ctx.closePath();ctx.fillStyle=i<158?'#c5672510':'#f09b3c0e';ctx.fill()
  ctx.strokeStyle='#6b321b60';ctx.lineWidth=rand()*1.8+.7;ctx.stroke()
 }
 for(let i=0;i<15;i++){
  ctx.rotate(1.71+rand());ctx.beginPath();ctx.moveTo(248,4);ctx.lineTo(i===0?57:160+rand()*64,0)
  ctx.lineTo(248,-rand()*5);ctx.fillStyle='#5e2a14cb';ctx.fill()
 }
 ctx.restore()
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshStandardMaterial({map,vertexColors:true,roughness:.8,bumpMap:map,bumpScale:.003})
}

export function firewood({scene,block,spot,ground}){
 let seed=813,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const x=1.72,z=23.45,y=ground(x,z),angle=-2.16,base=.57
 const yard=new T.Group(),mat=timber(rand)
 yard.name='Beech trail · Splitting block';yard.position.set(x,y,z);yard.rotation.y=angle
 scene.add(yard)
 block(x-.345,z-.345,x+.345,z+.345)
 block(.48,-.84,1.63,-.28,{x,z,angle})
 spot('kindling',x,y+.91,z,'Splitting block','Split firewood')

 let batch=[]
 function part(geo,tint,tile,u,h,w,rx=0,ry=0,rz=0){
  const g=geo.index?geo.toNonIndexed():geo
  const {uv,normal}=g.attributes,colors=[],color=new T.Color(tint)
  for(let i=0;i<uv.count;i++){
   const panel=tile===0&&Math.abs(normal.getY(i))>.99?1:tile
   const a=uv.getX(i),b=uv.getY(i)
   uv.setXY(i,(panel%2)*.5+.006+.488*a,(panel<2?.5:0)+.006+.488*b)
   colors.push(color.r,color.g,color.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(u,h,w)
  batch.push(g)
 }
 function assemble(name,shadow=true){
  const mesh=new T.Mesh(mergeGeometries(batch),mat)
  batch.forEach(g=>g.dispose());batch=[]
  mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=shadow;yard.add(mesh)
  return mesh
 }
 const timberBox=(u,h,w,a,b,c,tilt=0,tint=0xb89071)=>part(new RoundedBoxGeometry(a,b,c,1,.006),tint,2,u,h,w,tilt)
 const round=(r,h,arc=tau,start=0)=>new T.CylinderGeometry(r,r,h,arc===tau?24:18,1,false,start,arc)
 part(new T.CylinderGeometry(.361,.414,base+.14,40),0xecdbc0,0,0,(base-.14)/2,0)
 // Old cuts on the block and shavings scattered on the hillside.
 for(let i=0;i<55;i++){
  const a=rand()*tau,d=i<14?.235:.43+rand()*.41,u=d*sin(a),w=d*cos(a)
  const level=ground(x+u*cos(angle)+w*sin(angle),z+w*cos(angle)-u*sin(angle))-y
  if(i<14)part(new T.BoxGeometry(.003,.002,.099),0x865538,3,u,base+.0003,w,0,rand()-.5)
  else part(new T.BoxGeometry(.01+rand()*.02,.012,.025+rand()*.067),i%3?0xfce6b7:0xb68152,2,u,level+.007,w,rand()*.2,rand()*PI,.17)
 }
 // Twin rails, iron pins and an overlapping board roof keep the stack dry.
 for(const u of [.523,1.58])for(const w of [-.35,-.75]){
  timberBox(u,.407,w,.089,1.25+w*.25,.089)
  for(const h of [.126,.89])part(round(.013,.104),0x383732,3,u,h,w,PI/2)
 }
 for(const w of [-.35,-.75]){
  timberBox(1.052,.126,w,1.174,.093,.085)
  timberBox(1.052,.886+(w+.55)*.17,w,1.174,.082,.085)
 }
 for(let j=0;j<7;j++)timberBox(.485+j*.189,.942,-.55,.186,.048,.756,-.17,j%2?0x95624b:0x764934)
 for(let i=0;i<6;i++)timberBox(.58+i*.189,.964,-.55,.028,.022,.769,-.17,0x70432a)
 for(let i=0;i<3;i++){
  const radius=.103+i*.008
  part(round(radius,.34+i*.038),0xffefdf,0,-.49-.189*i,.115,-.49+.152*i)
 }
 assemble('Chopping block and drying rack')

 // Add a pair of billets for each stored unit, bottom to top. Only submit
 // the occupied part of the buffer, so an empty rack draws no wood.
 const levels=[0]
 for(let row=0;row<3;row++)for(let col=0;col<4;col++){
  const r=.111+rand()*.008,u=.694+col*.238,h=.172+r+row*.219
  const tint=[0xfff0d2,0xdeb990,0xecdaaf,0xefcea0][Math.floor(rand()*4)]
  const lean=(rand()-.5)*2.2
  for(const sign of [-1,1]){
   const depth=.47+rand()*.063,w=-.55+rand()*.045
   const du=sign*.003*cos(lean),dh=sign*.003*sin(lean)
   part(round(r,depth,PI,sign===1?0:PI),tint,0,u+du,h+dh,w,PI/2,0,lean)
   part(new T.PlaneGeometry(depth,2*r),tint,2,u+du,h+dh,w,0,-sign*PI/2,lean)
  }
  levels.push(batch.reduce((n,g)=>n+g.attributes.position.count,0))
 }
 const stack=assemble('Split larch')
 function apply(s){
  const n=T.MathUtils.clamp(s.wood|0,0,12)
  stack.geometry.setDrawRange(0,levels[n]);stack.visible=n>0
 }
 apply({wood:0})

 const halves=[-1,1].map(sign=>{
  part(round(.164,.36,PI,sign===1?0:PI),0xffecd1,0,0,.18,0)
  part(new T.PlaneGeometry(.328,.36),0xfff8dd,2,0,.18,0,0,-sign*PI/2)
  return assemble('Larch round',false)
 })
 // A curved ash haft with a leather grip, two brass ferrules and a
 // forged head. The origin lies at the sharpened edge.
 function handle(s){return v(0,.16-.023*sin(s*PI*1.65),-.063+s*.848)}
 function section(a,b,r,tint,panel=3){
  const curve=new T.CatmullRomCurve3(Array.from({length:8},(_,i)=>handle(a+(b-a)*i/7)))
  part(new T.TubeGeometry(curve,b-a<.05?1:14,r,12,false),tint,panel,0,0,0)
 }
 section(0,1,.023,0xda975b,2)
 section(.674,1,.026,0x7d3623,2)
 for(const s of [.188,.662,.975])section(s,s+.021,.028,0xdca454)
 for(let i=0;i<10;i++)section(.69+i*.028,.696+i*.028,.027,0x542618)
 for(const s of [0,1])part(round(.023,.009),0xcd9b66,3,...handle(s).toArray(),PI/2)
 for(const [lo,hi,tint] of [[0,.024,0xd0d5ce],[.024,.157,0x3c4548]]){
  const g=new T.BoxGeometry(1,hi-lo,1,1,3,7),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const h=p.getY(i)+(lo+hi)/2,r=h/.157,w=p.getZ(i)
   p.setXYZ(i,p.getX(i)*(.003+.074*r),h+.049*w*w*(1-r),w*(.214-.119*r))
  }
  g.computeVertexNormals();part(g,tint,3,0,0,0)
 }
 part(new RoundedBoxGeometry(.081,.091,.106,2,.008),0x464a49,3,0,.168,0)
 part(round(.013,.086),0xd49e51,3,0,.17,0,0,0,PI/2)
 const axe=assemble('Ash and steel',false)
 const chips=new T.InstancedMesh(new T.BoxGeometry(.009,.012,.049),new T.MeshStandardMaterial({color:0xf5c785}),19)
 yard.add(chips);chips.frustumCulled=false
 const chip=new T.Object3D()
 function rest(){
  chips.visible=false
  halves.forEach(m=>{m.position.set(0,base,0);m.rotation.set(0,0,0);m.scale.setScalar(1)})
  axe.position.set(-.028,.908,0);axe.rotation.set(-.21,-.99,.12)
 }
 rest()
 function start(camera,sound,finish,cancel){
  const hud=document.createElement('section')
  hud.id='split-wood';hud.dataset.ready='true'
  hud.setAttribute('role','dialog');hud.setAttribute('aria-label','Split firewood')
  hud.innerHTML=`<style>
  #split-wood{position:fixed;inset:0;z-index:10;touch-action:none;cursor:grab;padding:clamp(16px,4vmin,46px);background:linear-gradient(#101c18bd,transparent 24%,transparent 72%,#10191388);text-shadow:0 1px 7px #120e0c}
  #split-wood:active{cursor:grabbing}
  #split-wood h2{font-size:clamp(27px,4.7vmin,48px)}
  #split-wood small{color:var(--gold);margin-bottom:5px}
  #split-wood button{position:absolute;right:4vmin;top:4vmin;width:44px;height:44px;background:var(--glass);border-radius:50%;border:1px solid var(--line)}
  #split-wood aside{position:absolute;bottom:5%;left:50%;transform:translateX(-50%);border:1px solid var(--line);border-radius:22px;padding:11px 21px;width:max-content;max-width:95%;text-align:center;background:var(--glass);font-size:clamp(13px,2vmin,16px)}
  #split-wood kbd{margin:0 4px}
  #split-wood aside svg{transform:rotate(90deg);color:var(--gold);margin-right:8px}
  @media(pointer:coarse){#split-wood aside span{display:none}}
  </style><small aria-live="polite"></small><h2>Split firewood</h2>
  <button aria-label="Close">${icon('close')}</button>
  <aside>${icon('arrow')}Drag down to swing<span> or press <kbd>Space</kbd></span></aside>`
  document.body.append(hud)
  const counter=hud.querySelector('small'),exit=hud.querySelector('button')
  const old={p:camera.position.clone(),q:camera.quaternion.clone(),f:camera.fov}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let raf,done=false,count=0,drag=null,pull=0,startPull=0,time=null,impact=false,landed=false
  const update=()=>counter.textContent='Beech trail · '+count+' / 3 logs'
  update()
  function aim(jolt=0){
   camera.position.copy(yard.localToWorld(v(0,1.53+jolt,1.12)))
   camera.lookAt(x,y+.835,z)
   camera.fov=2*Math.atan(.447/Math.min(1,camera.aspect*1.55))*180/PI
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  function pose(t){
   const q=1-t
   axe.position.set(.233*q*q,.93+.205*q,.035*q)
   axe.rotation.set(.04+.25*q,.27+.37*q,-.22*q)
  }
  function clean(){
   if(done)return
   done=true;cancelAnimationFrame(raf);hud.remove()
   window.removeEventListener('keydown',key);window.removeEventListener('resize',resize)
   camera.position.copy(old.p);camera.quaternion.copy(old.q)
   camera.fov=old.f;camera.updateProjectionMatrix();camera.updateMatrixWorld()
   rest()
  }
  function swing(){
   if(done||time!==null)return
   startPull=pull;time=performance.now();drag=null;hud.dataset.ready='false'
   sound('brush',.47)
  }
  function key(e){
   if(e.code!=='Space'||e.target===exit||e.repeat)return
   e.preventDefault();swing()
  }
  function resize(){aim()}
  window.addEventListener('keydown',key);window.addEventListener('resize',resize)
  exit.onclick=()=>{clean();cancel()}
  hud.onpointerdown=e=>{
   if(e.target.closest('button')||e.button!==0||time!==null||drag)return
   hud.setPointerCapture(e.pointerId);drag={id:e.pointerId,y:e.clientY};pull=0
  }
  hud.onpointermove=e=>{
   if(e.pointerId!==drag?.id)return
   const d=sat((e.clientY-drag.y)/Math.min(145,innerHeight*.21))
   pull=.74*d;pose(pull)
   if(d===1)swing()
  }
  hud.onpointerup=e=>{
   if(e.pointerId!==drag?.id)return
   if(e.clientY>drag.y+7)swing()
   else{drag=null;pull=0;pose(0)}
  }
  hud.onlostpointercapture=e=>{
   if(e.pointerId===drag?.id){drag=null;pull=0;pose(0)}
  }
  function tick(now){
   if(done)return
   if(time!==null){
    const fall=155-120*startPull,ms=now-time-fall
    if(ms<0)pose(startPull+(1-startPull)*sat((now-time)/fall)**2)
    else{
     if(!impact){
      impact=true;count++;update();sound('axe',1.12,{pan:.04})
     }
     const t=ms*.001
     if(!reduced)aim(.015*sin(t*90)*Math.exp(-21*t))
     pose(1-ease(sat((t-.23)/.38)))
     axe.position.y-=.177*ease(sat(t/.12))*(1-ease(sat((t-.17)/.24)))
     for(const [i,m] of halves.entries()){
      const s=i?1:-1,a=1.73*sat(t*2.85)
      m.rotation.z=-s*a
      m.position.set(s*(.164*(1-cos(a))+.48*t),base+.164*sin(a)-4.9*Math.max(0,t-.28)**2,0)
     }
     chips.visible=t<.46
     if(chips.visible)for(let i=0;i<chips.count;i++){
      const a=i*2.4,d=t*(.49+i*.059)
      chip.position.set(d*sin(a),.921+t*(.35+(i%5)*.26)-4.9*t*t,d*cos(a))
      chip.rotation.set(t*19,a,t*14);chip.scale.setScalar(1-sat((t-.25)/.21))
      chip.updateMatrix();chips.setMatrixAt(i,chip.matrix)
     }
     chips.instanceMatrix.needsUpdate=true
     if(t>.43&&!landed){sound('floor',.63,{pan:count%2?-.29:.29});landed=true}
     if(t>=.61){
      if(count===3){clean();finish();return}
      rest();halves.forEach(m=>m.scale.set(1-count*.06,1,1-count*.06))
      pose(0);pull=0;impact=landed=false;time=null;hud.dataset.ready='true'
     }
    }
   }
   raf=requestAnimationFrame(tick)
  }
  aim();pose(0);raf=requestAnimationFrame(tick)
  return clean
 }
 return {apply,start}
}
