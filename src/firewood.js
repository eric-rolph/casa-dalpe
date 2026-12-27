import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {icon} from './ui.js'

const {PI,sin,cos}=Math, tau=2*PI
const v=(...p)=>new T.Vector3(...p)
const sat=t=>Math.min(1,Math.max(0,t))
const ease=t=>t*t*(3-2*t)

// Draw each cut once. Growth follows an off-center pith, then fades into sapwood.
function cut(ctx,rand,x,y,size,id){
 ctx.save();ctx.translate(x+size/2,y+size/2);ctx.scale(size/256,size/256)
 ctx.fillStyle='#5a382b';ctx.fillRect(-128,-128,256,256)
 const phase=id*2.17+.4
 function ring(r,dx=0,dy=0){
  ctx.beginPath()
  for(let j=0;j<=96;j++){
   const a=j*tau/96
   const d=r*(1+.034*sin(a*3+phase+r*.013)+.019*cos(5*a-phase)+.012*sin(11*a+r*.03))+.7*rand()
   ctx.lineTo(dx+d*cos(a),dy+d*sin(a))
  }
  ctx.closePath()
 }
 ring(118);ctx.fillStyle='#987049';ctx.fill()
 ring(114);ctx.fillStyle=id?['','#f5cd98','#e3bd90','#ffdcaa','#f1cd9e'][id]:'#d8b187';ctx.fill()
 ctx.clip()
 const dx=cos(phase)*17,dy=sin(phase)*12
 for(let r=141;r>2;r-=2.4+rand()*4){
  ring(r,dx,dy)
  ctx.fillStyle=r<89?'#ab47280b':'#cf834808';ctx.fill()
  ctx.lineWidth=.45+rand()*1.3;ctx.strokeStyle=rand()>.4?'#703b256e':'#8b522e48';ctx.stroke()
 }
 ctx.rotate(phase)
 for(let i=0;i<540;i++){
  ctx.fillStyle=rand()<.45?'#fff4ca3d':'#66392625'
  ctx.fillRect(rand()*250-125,rand()*240-120,1+rand()*23,.35+rand()*.65)
 }
 // Tapered checks with broken edges. The chopping block has deeper checks.
 for(let i=0;i<(id?5:9);i++){
  ctx.rotate(.51+rand()*.91)
  const len=i===0?(id?59:81):10+rand()*(id?24:47)
  const edge=[]
  let z=0
  ctx.beginPath()
  for(let j=0;j<=8;j++){
   z+=rand()*3-1.5
   const p=121-len*j/8
   ctx.lineTo(p,z);edge.push([p,z+(1-j/8)*(i===0?3:1.6)])
  }
  for(const [p,q] of edge.reverse())ctx.lineTo(p,q)
  ctx.fillStyle='#4a2619dd';ctx.fill()
 }
 ctx.restore()
}

// One atlas for bark, split grain, five cuts and a strip of forged metal.
function timber(rand){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,1024,1024)
 for(const bark of [true,false]){
  ctx.save();ctx.translate(0,bark?0:512);ctx.beginPath();ctx.rect(0,0,512,512);ctx.clip()
  ctx.fillStyle=bark?'#785543':'#ecc68e';ctx.fillRect(0,0,512,512)
  for(let i=0;i<1900;i++){
   let x=rand()*512,y=rand()*650-135,w=bark?rand()**4*14+1:rand()*2.5
   ctx.strokeStyle=rand()>.46?(bark?'#2a1b157a':'#892d163d'):(bark?'#d9ad864d':'#fff3be71')
   ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y)
   let d=rand()*(bark?100:486)
   for(let j=1;j<=7;j++){
    x+=bark?rand()*7-3.5:rand()*2-1
    ctx.lineTo(x,y+d*j/7)
   }
   ctx.stroke()
  }
  if(bark)for(let i=0;i<410;i++){
   let x=rand()*512,y=rand()*570-58
   const path=new Path2D();path.moveTo(x,y)
   for(let j=0;j<6;j++)path.lineTo(x+=rand()*6-3,y+=2+rand()*9)
   ctx.strokeStyle='#291c17aa';ctx.lineWidth=.9+rand()*2.5;ctx.stroke(path)
   ctx.save();ctx.translate(2,0);ctx.strokeStyle='#ffd59a61';ctx.lineWidth=.75;ctx.stroke(path);ctx.restore()
  }
  ctx.restore()
 }
 cut(ctx,rand,512,0,512,0)
 for(let i=0;i<4;i++)cut(ctx,rand,512+i%2*192,512+(i>>1)*192,192,i+1)
 ctx.fillStyle='#dedede';ctx.fillRect(512,900,384,124)
 for(let i=0;i<800;i++){
  ctx.fillStyle=rand()<.5?'#6262623a':'#ffffff73'
  ctx.fillRect(512+rand()*360,900+rand()*124,2+rand()*36,.5+rand())
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const wood=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.8,bumpMap:map,bumpScale:.003})
 const steel=new T.MeshStandardMaterial({map,vertexColors:true,roughnessMap:map,roughness:.47,metalness:.42})
 return {wood,steel}
}

// The woodpile at the camp wears the same colours, so they are drawn once.
let drawn=null
export function larch(){
 if(drawn)return drawn
 let seed=813;const mat=timber(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
 return drawn={...mat,seed}
}

export function firewood({scene,block,spot,ground}){
 const mat=larch();let seed=mat.seed;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const x=1.72,z=23.45,y=ground(x,z),angle=-2.16,base=.57
 const yard=new T.Group()
 yard.name='Beech trail · Splitting block';yard.position.set(x,y,z);yard.rotation.y=angle
 scene.add(yard)
 block(x-.345,z-.345,x+.345,z+.345)
 block(.48,-.84,1.63,-.28,{x,z,angle})
 spot('kindling',x,y+.91,z,'Splitting block','Split firewood')

 let batch=[]
 function part(geo,tint,tile,u,h,w,rx=0,ry=0,rz=0,id=0){
  const g=geo.index?geo.toNonIndexed():geo
  const {uv,normal,position}=g.attributes,colors=[],color=new T.Color(tint)
  const params=geo.parameters
  for(let i=0;i<uv.count;i++){
   const a=uv.getX(i),b=uv.getY(i)
   let px=960,py=768
   if(tile===0){
    // Both halves use the same coordinates in the original, uncut cylinder.
    const xx=position.getX(i),zz=position.getZ(i)
    const r=position.getY(i)>0?params.radiusTop:params.radiusBottom
    const angle=Math.atan2(xx,zz),phase=id*2.16
    // Hold the split plane fixed at x = 0 so exposed faces meet the bark.
    const scale=1+sin(angle)*(.025*sin(angle*4+phase)+.015*cos(angle*7+phase))
    position.setX(i,xx*scale);position.setZ(i,zz*scale)
    if(Math.abs(normal.getY(i))>.99){
     const n=id?(id-1)%4:0,half=id?96:256
     const cx=id?608+192*(n%2):768,cy=id?608+192*(n>>1):256
     px=cx+half*.96*xx/r;py=cy+half*.96*zz/r
    }else{
     const turn=(params.thetaStart+a*params.thetaLength)/tau
     px=5+turn*502;py=5+(1-b)*(id?356:502)+(id?(id*61)%143:0)
    }
   }else if(tile===2){
    const isTube=geo.type==='TubeGeometry'
    const alongU=isTube||params.width>Math.max(params.height,params.depth||0)||
     (params.depth>Math.max(params.height,params.width)&&Math.abs(normal.getX(i))>.5)
    const cross=alongU?b:a,length=alongU?a:b
    px=isTube?176+cross*88:7+cross*460
    py=519+length*498
   }else if(tile===4){
    px=520+a*366;py=907+b*110
   }
   uv.setXY(i,px/1024,1-py/1024)
   colors.push(color.r,color.g,color.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(u,h,w)
  batch.push(g)
 }
 function assemble(name,shadow=true,steelStart=0){
  const geo=mergeGeometries(batch)
  if(steelStart){
   geo.addGroup(0,steelStart,0)
   geo.addGroup(steelStart,geo.attributes.position.count-steelStart,1)
  }
  const mesh=new T.Mesh(geo,steelStart?[mat.wood,mat.steel]:mat.wood)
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
  if(i<14){
   const g=new T.PlaneGeometry(.0025+.004*sin(i*5)**2,.067+.05*sin(i*2)**2,2,4)
   const p=g.attributes.position
   for(let j=0;j<p.count;j++){
    const t=Math.floor(j/3)/4
    p.setX(j,p.getX(j)*sin(t*PI)+.0017*sin(12*t+i))
   }
   part(g,0x7f4a2b,3,u,base+.0009,w,-PI/2,rand()-.5)
  }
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
  part(round(radius,.34+i*.038),[0xffefdf,0xe8dabf,0xf5d7c0][i],0,-.49-.189*i,.115,-.49+.152*i,0,0,0,i+1)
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
   part(round(r,depth,PI,sign===1?0:PI),tint,0,u+du,h+dh,w,PI/2,0,lean,1+row*4+col)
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
  part(round(.164,.36,PI,sign===1?0:PI),0xfff3e2,0,0,.18,0,0,0,0,4)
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
 section(.674,1,.026,0x7d3623)
 for(const s of [.188,.662,.975])section(s,s+.021,.028,0xdca454)
 for(let i=0;i<10;i++)section(.69+i*.028,.696+i*.028,.027,0x542618)
 for(const s of [0,1])part(round(.023,.009),0xcd9b66,3,...handle(s).toArray(),PI/2)
 const steelStart=batch.reduce((n,g)=>n+g.attributes.position.count,0)
 for(const [lo,hi,tint] of [[0,.018,0xf1f3ed],[.018,.157,0x858d90]]){
  const g=new T.BoxGeometry(1,hi-lo,1,1,3,7),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const h=p.getY(i)+(lo+hi)/2,r=h/.157,w=p.getZ(i)
   p.setXYZ(i,p.getX(i)*(.003+.074*r),h+.049*w*w*(1-r),w*(.214-.119*r))
  }
  g.computeVertexNormals();part(g,tint,4,0,0,0)
 }
 part(new RoundedBoxGeometry(.081,.091,.106,2,.008),0x787977,4,0,.168,0)
 // A rolled socket seats the wood in the eye, just past the curved poll.
 part(round(.03,.015),0x636767,4,0,handle(.143).y,.058,PI/2)
 part(round(.026,.006),0xb5a68a,4,0,handle(.154).y,.067,PI/2)
 part(round(.013,.086),0xd49e51,3,0,.17,0,0,0,PI/2)
 const axe=assemble('Ash and steel',false,steelStart)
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
  const update=()=>counter.textContent=count+' / 3 logs'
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
 return {apply,start,cutMap:mat.wood.map}
}
