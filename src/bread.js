import * as T from 'three'
import {hearth} from './orto.js'
import {cookware,vapourMask} from './patina.js'

const {PI,cos,sin,abs,pow,exp,sqrt,max,min,hypot}=Math
const clamp=x=>max(0,min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const v=(...a)=>new T.Vector3(...a)
const here=[0,0,0]

// The dough, its cut edge and the draped cloth share one shape in metres.
function dome(x,z,y){
 return y<0?max(0,.035+.077*y):.035+.092*pow(y,.79)+.0016*sin(8*x+z*7)*cos(6*z)
}
function pattern(r,kind,rand){
 const c=document.createElement('canvas'),n=c.width=c.height=512
 const q=c.getContext('2d')
 q.fillStyle=kind==='towel'?'#fff4dc':kind==='crumb'?'#ffe3ab':'#fff8ed'
 q.fillRect(0,0,n,n)
 if(kind==='towel'){
  for(let j=0;j<2;j++){
   q.fillStyle='rgba(164,12,19,.65)'
   for(let x=0;x<512;x+=64)q.fillRect(x,0,32,512)
   for(let x of [6,11,499,504]){
    q.fillStyle='#8e2125';q.fillRect(x,0,2,512)
    q.fillStyle='#fff8c5';q.fillRect(x+2,0,1,512)
   }
   q.translate(512,0);q.rotate(PI/2)
  }
  for(let i=0;i<512;i+=2){
   q.fillStyle=i%4?'#ffffff38':'#4d180f35'
   q.fillRect(i,0,1,n);q.fillRect(0,i,n,1)
  }
 }else if(kind==='crumb'){
  for(let j=0;j<1600;j++){
   const x=rand()*n,y=rand()*n,d=1+rand()**4*15
   q.beginPath();q.ellipse(x,y,d*.64,d,rand()-.5,0,2*PI)
   q.fillStyle='#9d562c87';q.fill()
   q.strokeStyle='#fff2bbbf';q.lineWidth=d*.17;q.stroke()
  }
 }else{
  for(let i=0;i<4100;i++){
   const x=rand()*n,y=rand()*n,d=.42+rand()**5*3.6
   q.fillStyle=i%5?'#69331946':'#ffffff8f'
   q.beginPath();q.ellipse(x,y,d*.53,d,rand()*PI,0,2*PI);q.fill()
  }
 }
 const pixels=q.getImageData(0,0,n,n)
 for(let i=0;i<pixels.data.length;i+=4){
  const a=rand()*63-35
  for(let j=i;j<i+3;j++)pixels.data[j]+=a
 }
 q.putImageData(pixels,0,0)
 const tx=new T.CanvasTexture(c)
 tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
 r.cleanup(()=>tx.dispose())
 return tx
}

// The first incision sets the slant of both marks. Each stroke opens only
// its own side, so the untouched part remains supple while the blade moves.
const lean=first=>first===1?-.32:.41
function bakery(r,rand,w=68,h=56){
 const base=r.group()
 let first=-1
 const crust=pattern(r,'bread',rand),insides=pattern(r,'crumb',rand)
 const outside=r.mat(0xffffff,{map:crust,bumpMap:crust,bumpScale:.0013,vertexColors:true})
 const inside=r.mat(0xffffff,{map:insides,bumpMap:insides,bumpScale:.003,side:T.DoubleSide})
 const halves=[0,1].map(k=>{
  const half=r.group(here,base)
  const shape=new T.SphereGeometry(1,w,h,k*PI,PI)
  const {position:p}=shape.attributes,xyz=p.array.slice()
  const colors=new T.BufferAttribute(new Float32Array(3*p.count),3)
  shape.setAttribute('color',colors)
  const skin=r.mesh(shape,outside,here,half);skin.frustumCulled=false
  // The cut section follows the actual rim of the half-loaf.
  const face=new T.BufferGeometry(),pts=[0,.055,0],uv=[.5,.42],ind=[]
  const edge=[...Array.from({length:h+1},(_,i)=>i*(w+1)),...Array.from({length:h-1},(_,i)=>(h-1-i)*(w+1)+w)]
  for(let i=0;i<edge.length;i++){
   const j=edge[i],x=xyz[j*3],y=xyz[j*3+1],z=xyz[j*3+2]
   const rim=abs(abs(x)-.23)
   const d=dome(x,0,y)+smooth(y*4)*(.005*exp(-((rim-.162)**2)*1200)-.009*smooth((.146-rim)*16))
   pts.push(x*.152,d,0);uv.push(.5+x*.5,d/.129)
   ind.push(0,i+1,(i+1)%edge.length+1)
  }
  face.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  face.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  face.setIndex(ind);face.computeVertexNormals()
  const crumb=r.mesh(face,inside,here,half);crumb.visible=false
  const cream=new T.Color(0xffe5aa),tint=new T.Color(),toast=new T.Color(),flour=new T.Color(0xffecbf)
  const seed=new T.Color(0x531d09),warm=new T.Color(0xd88023)
  const baked=new T.Color(0xffba4f)
  function form(knead,proof,cut,heat,direction){
   const spread=.84+.099*proof+.061*heat
   const tilt=lean(first)
   const left=typeof cut==='number'?cut:cut[0],right=typeof cut==='number'?cut:cut[1]
   for(let i=0;i<p.count;i++){
    const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2]
    const a=x-tilt*z+.013*sin(30*z)
    const groove=abs(a-.23*Math.sign(a))
    const distance=a<0?left:right
    const stroke=smooth((distance*1.72-.79-z)*7)*smooth((.79-abs(z))*7)*smooth(y*4)
    const split=smooth((.068+heat*.078-groove)*16)*stroke
    const curl=stroke*exp(-((groove-.1-heat*.062)**2)*1200)
    const press=knead*exp(-((z-direction*.37)**2)*2.8)*max(0,y)
    const h=dome(x,z,y)
    const up=h*(.67+.22*proof+.11*heat)*(1-.45*press)
    p.setXYZ(i,x*.152*spread*(1+.17*knead),max(0,up+.005*curl-.009*split),z*.132*spread*(1+.15*knead)+.043*direction*knead)
    const irregular=sin(34*x+cos(16*z))+cos(z*47+x*26)+sin(x*6+z*9)
    const dust=sin(12*x+z*9)+cos(z*9+x*4)+.9*sin(174*x+191*z+cos(13*x))
    const fleck=smooth((dust+irregular*.35-.35)*.42)*smooth(y*2)
    toast.copy(seed).lerp(warm,clamp(.39+y*.5+irregular*.064-curl*.48))
    toast.lerp(baked,.85*split).lerp(flour,fleck*.48*(1-split))
    tint.copy(cream).multiplyScalar(.81+.19*y-.36*split+.025*irregular).lerp(toast,heat)
    colors.setXYZ(i,tint.r,tint.g,tint.b)
   }
   colors.needsUpdate=p.needsUpdate=true
   shape.computeVertexNormals()
  }
  return {form,half,crumb}
 })
 return {base,slant:s=>{first=s},shape:(press=0,rise=0,cut=0,heat=0,direction=0)=>halves.forEach(q=>q.form(press,rise,cut,heat,direction)),
  open(t){
   for(const [i,{half,crumb}] of halves.entries()){
    crumb.visible=t>.001
    half.position.z=(i?-.038:.069)*t
    half.rotation.y=(i?.095:-.43)*t
    half.position.x=(i?-.007:.036)*t
   }
  }}
}

// Static, lower-density version for the shared picnic table. Keep one per world.
export function tableLoaf(){
 let seed=89121
 const loaf=bakery({
  cleanup(){},
  group(pos=here,parent){
   const g=new T.Group()
   g.position.set(...pos);parent?.add(g);return g
  },
  mat:(color,opts)=>new T.MeshStandardMaterial({color,...opts}),
  mesh(geom,material,pos,parent){
   const m=new T.Mesh(geom,material)
   m.position.set(...pos);m.castShadow=m.receiveShadow=true
   parent.add(m);return m
  }
 },()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),36,28)
 loaf.shape(0,1,1,1)
 loaf.open(1)
 let first=-1
 loaf.base.userData.score=side=>{
  const next=side===1?1:-1
  if(next===first)return
  first=next;loaf.slant(first);loaf.shape(0,1,1,1)
 }
 loaf.base.traverse(m=>m.frustumCulled=true)
 return loaf.base
}

function cloth(r,rand){
 const map=pattern(r,'towel',rand)
 const g=new T.PlaneGeometry(1,1,80,56)
 const q=r.mesh(g,r.mat(0xffffff,{map,bumpMap:map,bumpScale:.001,side:T.DoubleSide}))
 const {position:p,uv}=g.attributes
 q.frustumCulled=false
 function drape(t,rise){
  for(let i=0;i<p.count;i++){
   const a=uv.getX(i),b=uv.getY(i)
   const x=-.274+a*(.107+.404*t),z=(b-.5)*.402
   const X=x+.007*sin(13*b+3*a),Z=z+.009*sin(18*a+5*b)
   const d=hypot(X*6.5,Z*7.65)
   const drag=.084*a*sin(t*PI)
   const pleat=.010*(1-t)*cos(a*PI*11+b*1.8)
   const ridge=.006*sin(13*a+17*b)+.007*sin(39*a-21*b)
   // Use actual folded coordinates. Keep a continuous upper envelope over the
   // dough even as the ridges migrate diagonally when the cloth is pulled.
   const span=.84+.099*rise
   const rad=hypot(X/.152,Z/.132)/span
   const top=.045+(.67+.22*rise)*(.037+.092*pow(max(0,1-(rad*.92)**2),.395))
   const envelope=.037+max(0,top-.037)*(1-smooth((rad-1.02)/.33))
   const draped=.048+.117*(1-smooth((d-.32)/1.12))+ridge*smooth(d)
   const resting=.052+pleat+.004*cos(14*b+7*a)
   const height=resting*(1-t)+draped*t+drag
   p.setXYZ(i,X,max(height,envelope+.003*abs(sin(37*a-24*b))),Z)
  }
  p.needsUpdate=true;g.computeVertexNormals()
 }
 return {mesh:q,drape}
}


function arc(r,p,m,points,diameter,segments=18){
 return r.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>v(...a))),segments,diameter,7),m,here,p)
}
function torus(r,p,m,R,d,at){
 const q=r.mesh(new T.TorusGeometry(R,d,8,48),m,at,p)
 q.rotation.x=PI/2
 return q
}
function shadow(r,p,at,w,d){
 const root=r.group(at,p)
 for(let i=0;i<4;i++){
  const q=r.mesh(new T.CircleGeometry(1,42),new T.MeshBasicMaterial({color:0x1d100a,transparent:true,opacity:.145,depthWrite:false}),[0,i*.0001,0],root)
  q.rotation.x=-PI/2
  q.scale.set((1.27-.12*i)*w,(1.27-.12*i)*d,1)
 }
 return root
}
// A shallow birch peel with a brass-lined hanging eye and inlaid walnut edges.
function paddle(r,p){
 const q=r.group(here,p)
 const outline=new T.Shape()
 outline.moveTo(.021,.318)
 outline.bezierCurveTo(.021,.23,.038,.221,.152,.172)
 outline.quadraticCurveTo(.195,.156,.195,.108)
 outline.lineTo(.195,-.15)
 outline.quadraticCurveTo(.195,-.191,.154,-.191)
 outline.lineTo(-.154,-.191)
 outline.quadraticCurveTo(-.195,-.191,-.195,-.15)
 outline.lineTo(-.195,.108)
 outline.quadraticCurveTo(-.195,.156,-.152,.172)
 outline.bezierCurveTo(-.038,.221,-.021,.23,-.021,.318)
 outline.bezierCurveTo(-.021,.351,.021,.351,.021,.318)
 const hole=new T.Path();hole.absarc(0,.317,.009,0,2*PI)
 outline.holes.push(hole)
 const g=new T.ExtrudeGeometry(outline,{depth:.012,bevelThickness:.002,bevelSize:.002,bevelSegments:2})
 const m=r.wood(0xf2bb72)
 const {uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,1.62*position.getY(i)+.4,position.getX(i)*2+.5)
 g.rotateX(PI/2)
 r.mesh(g,m,here,q)
 torus(r,q,r.metal(0xcf914c),.0085,.0019,[0,.002,.317])
 const trim=r.wood(0x75421f)
 for(let s of [-1,1])r.box(trim,[s*.168,.002,0],[.004,.0006,.31],.0002,q)
 return q
}

function preparation(r,p,rand){
 const {wood,mat,mesh,box,rod}=r
 const dark=wood(0x714324),rim=wood(0x91532b),gold=r.metal(0xf1b961)
 box(dark,[0,.015,0],[.578,.03,.461],.012,p)
 box(wood(0xebb064),[0,.03,0],[.57,.012,.452],.006,p)
 for(let sign of [-1,1]){
  for(let w of [.254,.261])box(rim,[sign*w,.036,0],[w===.254?.002:.006,.0007,.441],.0002,p)
  for(let s of [-1,1])rod(gold,[sign*.258,.034,s*.18],[sign*.258,.037,s*.18],.004,.004,p,20)
 }
 shadow(r,p,[0,.0006,0],.262,.21)
 // Loose and swept flour on the board.
 const grains=new T.BufferGeometry(),pts=[]
 for(let i=0;i<1180;i++){
  const a=i*2.4,d=sqrt(rand())*.187
  const x=cos(a)*(d+.032),z=sin(a)*d*.9
  pts.push(x,.0368,z)
 }
 grains.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 p.add(new T.Points(grains,new T.PointsMaterial({color:0xffedcf,size:.00121,transparent:true,opacity:.62,depthWrite:false})))
 // A hand-thrown bowl and scoop behind the walnut edge.
 const bowl=r.group([-.154,0,-.337],p)
 const rimBlue=mat(0x265863,{roughness:.28}),band=mat(0xf8ebcb,{roughness:.28})
 const path=[[0,0],[.058,0],[.058,.009],[.078,.027],[.094,.052],[.1,.076],[.101,.084],[.095,.087],[.084,.051],[.071,.035],[0,.013]]
 mesh(new T.LatheGeometry(path.map(([x,y])=>new T.Vector2(x,y)),56),rimBlue,here,bowl)
 for(const y of [.084,.071,.063])torus(r,bowl,band,y===.084?.099:y===.071?.1:.097,y===.084?.0034:.0011,[0,y,0])
 r.sphere(mat(0xfff1cf),[0,.056,0],[.09,.024,.09],bowl)
 rod(rim,[-.021,.066,.016],[-.15,.153,-.037],.012,.007,bowl)
 shadow(r,p,[-.154,.001,-.337],.066,.061)
 // Two overlapping ears of rye.
 const straw=mat(0xd19946),tips=mat(0xf0c979)
 for(let k=0;k<2;k++){
  const stalk=r.group([.053+k*.033,.006,-.309+k*.031],p)
  stalk.rotation.y=k?.38:.04
  rod(straw,here,[.214,0,0],.0013,.001,stalk)
  for(let i=0;i<16;i++){
   const d=(i%2?1:-1),x=.117+i*.0053
   r.sphere(i%2?tips:straw,[x,.002,d*.004],[.008,.0037,.0034],stalk).rotation.y=-d*.58
   rod(tips,[x,.002,d*.003],[x+.032,.002,d*.011],.00045,.0002,stalk,5)
  }
 }
}

function dutchOven(r,p,rand){
 const iron=cookware(r.mat,'iron'),steel=r.metal(0x8b867c),ash=0x51463c
 const path=[[0,.366],[.167,.366],[.185,.37],[.194,.383],[.206,.519],[.209,.533],[.209,.542],[.194,.542],[.178,.4],[.17,.387],[0,.387]]
 r.mesh(new T.LatheGeometry(path.map(([x,y])=>new T.Vector2(x,y)),64),iron,here,p)
 for(let y of [.539,.522])torus(r,p,steel,.208,.0032,[0,y,0])
 for(let s of [-1,1]){
  arc(r,p,iron,[[s*.198,.51,.065],[s*.251,.54,.054],[s*.251,.54,-.054],[s*.198,.51,-.065]],.011)
 }
 // Low trivet straddling the stone ring.
 torus(r,p,iron,.17,.015,[0,.351,0])
 for(let i=0;i<3;i++){
  const a=PI*(i*2/3+.135)
  r.rod(iron,[cos(a)*.17,.352,sin(a)*.17],[cos(a)*.42,.011,sin(a)*.42],.017,.021,p)
 }
 // The front plank on its own short legs holds the hot lid.
 r.box(r.wood(0xae733f),[0,.353,.569],[.71,.044,.39],.009,p)
 for(let s of [-1,1])r.rod(r.wood(0x733820),[s*.283,0,.59],[s*.283,.342,.59],.052,.042,p)
 const lid=r.group(here,p)
 r.rod(cookware(r.mat,'lid'),[0,0,0],[0,.018,0],.211,.21,lid,64)
 torus(r,lid,iron,.204,.01,[0,.023,0])
 torus(r,lid,steel,.204,.0025,[0,.033,0])
 arc(r,lid,iron,[[-.067,.014,0],[-.046,.062,0],[.046,.062,0],[.067,.014,0]],.01)
 r.rod(r.metal(0xb57233),[-.039,.065,0],[.039,.065,0],.011,.011,lid)
 const embers=r.group(here,lid)
 const red=r.mat(0xa23417,{emissive:0xe7390a,emissiveIntensity:.69})
 const stone=r.mat(ash),black=r.mat(0x322720)
 for(let i=0;i<62;i++){
  const d=.087+rand()*.085,a=i*2.4,b=.009+rand()*.016
  const o=r.mesh(new T.DodecahedronGeometry(b),i%6?i%3?stone:black:red,[cos(a)*d,.017+b*.47,sin(a)*d],embers)
  o.rotation.y=i;o.scale.set(1,.68,.97)
 }
 r.update(t=>{red.emissiveIntensity=.61+.24*cos(t*8)+.12*sin(t*21)})
 function cover(t){
  const q=smooth((t-.17)/.64)
  lid.position.set(0,.375+.295*smooth(t/.31)-.128*smooth((t-.73)/.27),.572*(1-q))
  lid.rotation.x=.086*sin(t*2*PI)
 }
 return {cover,lid,embers}
}

function knife(r,p){
 const q=r.group(here,p)
 const path=new T.Shape()
 // Even at the back of the stroke the ferrule stays beyond the near crust.
 path.moveTo(-.232,.045);path.quadraticCurveTo(-.216,.007,-.175,.002)
 path.lineTo(.215,0);path.lineTo(.226,.045);path.closePath()
 const g=new T.ExtrudeGeometry(path,{depth:.0026,bevelThickness:.0006,bevelSize:.0008,bevelSegments:1})
 r.mesh(g,cookware(r.mat,'moka'),[0,0,-.0013],q)
 const m=r.wood(0x773818),b=r.metal(0xe7b76f)
 r.box(m,[.279,.029,0],[.132,.031,.024],.008,q)
 r.box(b,[.217,.028,0],[.01,.036,.026],.002,q)
 for(let i of [.236,.309])r.rod(b,[i,.029,-.0128],[i,.029,.0128],.003,.003,q)
 return q
}


export function bake(r){
 const {root,state,sound}=r
 let roll=89121
 const rand=()=>((roll=Math.imul(1664525,roll)+1013904223>>>0)/4294967296)
 const table=r.group(),pit=r.group()
 const bread=bakery(r,rand),loaf=bread.base
 preparation(r,table,rand)
 const {drape:towel,mesh:clothMesh}=cloth(r,rand)
 const tool=knife(r,table)
 const oven=dutchOven(r,pit,rand)
 const peel=paddle(r,pit)
 const contact=shadow(r,root,[0,.0366,0],.127,.114)
 const lamp=r.light([-.27,.752,.34],.46,1.88)
 // Single bread lame with a maple grip, two rivets and a brass ferrule.
 const scorer=r.group()
 const brass=r.metal(0xb88249)
 const blade=cookware(r.mat,'moka')
 r.box(blade,[0,.017,.006],[.0018,.034,.046],.0007,scorer).rotation.x=.29
 r.box(brass,[0,.038,.012],[.012,.017,.022],.002,scorer).rotation.x=.39
 r.box(r.wood(0xa65f32),[0,.076,.03],[.017,.087,.021],.006,scorer).rotation.x=.48
 for(const [y,z] of [[.054,.018],[.099,.042]])r.rod(brass,[-.009,y,z],[.009,y,z],.0022,.0022,scorer)
 const steam=r.group()
 const wisps=Array.from({length:7},(_,i)=>{
  const m=new T.MeshBasicMaterial({color:0xfff7e7,alphaMap:vapourMask(),side:T.DoubleSide,transparent:true,depthWrite:false})
  return r.mesh(new T.PlaneGeometry(.065,.151),m,here,steam)
 })
 const crumbs=Array.from({length:42},()=>{
  const d=.001+rand()*.0027
  const o=r.mesh(new T.IcosahedronGeometry(d),rand()>.5?0x945023:0xf9cf86,here,table)
  o.rotation.set(rand(),rand(),rand());o.visible=false
  return {o,x:rand()-.5,z:rand()-.5,j:rand()*.58}
 })
 let vapour=0
 r.update(t=>{
  steam.visible=vapour>0
  if(!steam.visible)return
  for(let i=0;i<wisps.length;i++){
   const q=wisps[i],h=(t*.57+i*.341)%1,a=i*2.4+t*.55
   q.position.set(.083*cos(a)+h*.036*sin(a+h*3),.041+.211*h,.057*sin(a))
   q.quaternion.copy(r.camera.quaternion)
   q.material.opacity=sin(h*PI)*vapour*.21
  }
 })
 const fire=r.game.places.fire
 const old={lit:fire.lit.visible,pot:fire.pot.visible,serve:fire.serve.visible}
 const lightFire=lit=>{
  fire.lit.visible=lit||old.lit
  fire.serve.visible=!lit&&old.serve
  fire.pot.visible=!lit&&old.pot
 }
 r.cleanup(()=>lightFire(false))
 let stage=Number.isInteger(state.dough)&&state.dough>=0&&state.dough<8?state.dough:0
 let first=stage>=3&&abs(state.doughMark)===1?state.doughMark:stage>3?-1:0
 bread.slant(first)
 r.offset=stage+(first?1:0)
 r.total=9-r.offset
 r.detailStatus=()=>({breadStage:stage,firstCut:first})
 function advance(seconds,move,hint){
  stage++
  state.dough=stage
  r.save()
  if(!seconds){step();return}
  r.hint(hint)
  r.tween(seconds,move,step)
 }
 function step(){
  const hot=stage>=4&&stage<7
  table.visible=!hot;pit.visible=hot
  clothMesh.visible=!hot
  scorer.visible=stage===3
  peel.visible=stage===4
  tool.visible=stage===7
  oven.lid.visible=stage>4
  oven.embers.visible=stage===6
  lightFire(hot)
  contact.visible=true
  if(hot){
   root.position.set(hearth[0],0,hearth[1])
   lamp.position.set(.29,1.173,.43);lamp.intensity=.74
   r.view([-.014,1.34,1.171],[0,.467,.19],42,root,.001)
   loaf.position.set(0,.387,0)
   contact.position.set(0,.3877,0)
   bread.shape(0,1,1,stage===6?1:0)
  }else{
   root.position.set(5.824,.884,6.087)
   lamp.position.set(-.27,.752,.34);lamp.intensity=.48
   if(stage===7)r.view([.126,.483,.65],[.018,.094,.014],r.camera.aspect<.6?49:39,root,.001)
   else r.view([.038,.636,.459],[0,.069,-.012],40,root,.001)
   loaf.position.set(0,.0368,0)
   contact.position.set(0,.0366,0)
   towel(stage===2?1:0,stage>=2?1:0)
   bread.shape(0,stage>=2?1:0,stage===7?1:0,stage===7?1:0)
  }
  if(stage===0){
   let beat=0
   r.step({mode:'scrub',passes:4,seconds:3.4,from:[0,.097,.087],to:[0,.097,-.091],
    hint:'Knead back and forth to round the dough',surface:'dough',
    move(t){
     const f=t*4
     const load=abs(sin(PI*f))
     bread.shape(load,0,0,0,cos(PI*f))
     contact.scale.set(1+.19*load,1,1+.16*load)
     contact.position.z=.038*load*cos(PI*f)
     if(f>beat+.28){beat++;sound('dough',.57)}
    },done(){sound('brush',.4);advance(0)}})
  }else if(stage===1){
   r.step({from:[-.174,.061,0],to:[.23,.061,0],hint:'Draw the checked cloth over the dough',seconds:1.4,
    move:t=>towel(t,0),fx:'cloth',done:()=>{
     advance(1.07,t=>{
      bread.shape(0,smooth(t));towel(1,smooth(t))
     },'A little time to rise')
    }})
  }else if(stage===2){
   r.step({from:[.23,.061,0],to:[-.174,.061,0],seconds:1.32,hint:'Peel the cloth back to the left',surface:'fibre',
    move:t=>towel(1-t,1),fx:'cloth',done:()=>advance(0)})
  }else if(stage===3){
   function score(){
    const point=(side,t)=>{
     const z=(t-.5)*1.5,x=side*.23+lean(first||side)*z
     const h=.0368+.89*dome(x,z,sqrt(max(0,1-x*x-z*z)))
     return [x*.152*.939,h,z*.132*.939]
    }
    const choices=(first?[-first]:[-1,1]).map(side=>({
     side,from:point(side,0),to:point(side,1),
     label:first?'Follow the first cut with a parallel stroke':'Draw the blade toward you'
    }))
    let selected=choices[0]
    function draw(t){
     const side=selected.side
     scorer.position.set(...point(side,t))
     scorer.rotation.y=Math.atan(lean(first||side)*.152/.132)
     bread.slant(first||side)
     bread.shape(0,1,side===-1?[t,first?1:0]:[first?1:0,t])
    }
    r.step({from:selected.from,to:selected.to,seconds:1.18,grips:true,
     choices:()=>choices,choose:q=>{selected=q;draw(0)},
     hint:first?selected.label:'Choose a side and draw the first cut toward you',surface:'steel',
     move:draw,fx:'snip',done(){
      const start=scorer.position.clone()
      if(!first){
       first=state.doughMark=selected.side;r.save()
       const next=v(...point(-first,0))
       r.hint('One more mark')
       r.tween(.38,t=>{
        scorer.position.lerpVectors(start,next,smooth(t))
        scorer.position.y+=.085*sin(t*PI)
       },score)
      }else advance(.46,t=>{
       scorer.position.y=start.y+.126*t;scorer.position.x=start.x+.36*t
      },'Ready for the embers')
     }})
   }
   score()
  }else if(stage===4){
   const load=t=>{
    const y=.593+.025*sin(t*PI)
    peel.position.set(0,y,.423*(1-t))
    loaf.position.copy(peel.position);loaf.position.y+=.0022
    contact.position.copy(loaf.position);contact.position.y+=.0002
   }
   r.step({from:[0,.598,.504],to:[0,.598,.081],seconds:1.56,hint:'Slide the wooden peel over the iron pot',
    move:load,done(){
     advance(.83,t=>{
      peel.position.z=.91*t
      peel.rotation.x=-.12*sin(t*PI)
      loaf.position.y=.5952-.2082*pow(smooth((t-.32)/.5),1.4)
      contact.position.set(0,.3877,0)
      contact.scale.setScalar(smooth((t-.52)/.27))
      if(t>=.83&&peel.visible){peel.visible=false;sound('dough',.52)}
     },'A soft landing')
    }})
  }else if(stage===5){
   r.step({from:[0,.441,.572],to:[0,.608,0],seconds:1.38,hint:'Set the lid over the dough',surface:'steel',
    move:oven.cover,fx:'ironLid',done(){
     sound('fire',.81)
     oven.embers.visible=true
     advance(1.97,t=>{
      const q=smooth(t*2.6)
      oven.embers.scale.setScalar(q)
      oven.embers.position.y=.194*(1-q)
      bread.shape(0,1,1,smooth(t))
      lamp.intensity=.74+.44*sin(t*PI)**2
     },'Baking under the embers')
    }})
  }else if(stage===6){
   steam.position.set(0,.507,0)
   r.step({from:[0,.608,0],to:[0,.441,.572],seconds:1.7,hint:'Lift the iron lid back onto the stand',surface:'steel',
    move(t){oven.cover(1-t);vapour=smooth((t-.3)*3)},fx:'ironLid',done(){
     sound('fire',.39)
     advance(1.18,t=>{vapour=1-.4*t},'A golden crust')
    }})
  }else{
   steam.position.set(0,.148,0);vapour=.6
   let beat=0
   r.step({mode:'scrub',from:[.296,.185,0],to:[.213,.185,0],passes:3,seconds:2.68,hint:'Saw gently through the warm crust',surface:'crust',
    move(t){
     tool.position.set(.049*cos(3*PI*t),.166-.129*t,0)
     if(t*3>beat+.38){beat++;sound('crust',.57)}
     for(const {o,x,z,j} of crumbs){
      const u=smooth((t-j)/.24)
      o.visible=u>0
      o.position.set(Math.sign(x)*(.128+.165*abs(x)*u),.039+.09*sin(PI*u),.31*z*u)
     }
    },done(){
     state.breadPattern=first
     delete state.doughMark;delete state.dough
     r.earn()
     sound('wood',.39)
     r.hint('One half to keep and one to share')
     r.tween(2.55,t=>{
      const u=smooth((t-.07)*3.42)
      tool.position.set(-.049+.27*smooth(t*3),.037+.612*smooth(t*3.82),0)
      tool.visible=t<.38
      bread.open(u)
      vapour=.66+.34*sin(t*PI)
     },()=>r.finish())
    }})
  }
 }
 step()
}
