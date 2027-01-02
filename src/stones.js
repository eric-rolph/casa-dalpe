import * as T from 'three'

// Trail from the lower left canvas to the upper right baita, read in row order.
// Every board admits a walk across all fifteen stones. Shortcuts count, too.
const routes=[
 [10,5,0,1,6,11,12,7,2,3,8,13,14,9,4],
 [10,11,6,5,0,1,2,7,12,13,14,9,8,3,4],
 [10,5,0,1,2,3,8,7,6,11,12,13,14,9,4],
 [10,11,12,7,6,5,0,1,2,3,8,13,14,9,4],
 [10,5,0,1,2,7,6,11,12,13,14,9,8,3,4],
 [10,11,12,13,14,9,8,7,6,5,0,1,2,3,4],
 [10,5,0,1,6,11,12,13,14,9,8,7,2,3,4],
 [10,11,6,5,0,1,2,3,8,7,12,13,14,9,4]
]
const V=(...a)=>new T.Vector3(...a),pi=Math.PI,half=pi/2,pitch=.148
const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
const vector=(d,r,y)=>V(dirs[d][0]*r,y,dirs[d][1]*r)
const xAt=i=>(i%5-2)*pitch,zAt=i=>(Math.floor(i/5)-1)*pitch
const first=[1,2,0,1,0, 0,1,0,1,0, 0,2,1,0,1]

function makeSmokeTex(){
 const n=64,data=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const r=Math.hypot((x+.5)/n-.5,(y+.5)/n-.5)*2
  const a=Math.max(0,1-r)
  const v=a*a*(3-2*a)
  const i=(y*n+x)*4
  data[i]=235;data[i+1]=232;data[i+2]=226;data[i+3]=Math.round(v*120)
 }
 const t=new T.DataTexture(data,n,n)
 t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true
 return t
}

export function stones({root,sound,caption,onChange}){
 let seed=29337,level=-1,won=false,after=0
 let hovered=-1,cursor=-1,history=[],startSteps=[],hintIdx=-1,hintLeft=0
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const mat=color=>new T.MeshStandardMaterial({color,roughness:.82})
 const add=(parent,geo,m,x=0,y=0,z=0)=>{
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o
 }
 // Bake the village, leaves and joinery into a single vertex-painted mesh.
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.85})
 let xyz=[],rgb=[],norm=[]
 function dab(geo,c,x,y,z,rotation=[0,0,0],shade=0){
  const g=geo.index?geo.toNonIndexed():geo
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)))
  const p=g.attributes.position,n=g.attributes.normal,col=new T.Color(c)
  for(let i=0;i<p.count;i++){
   const X=p.getX(i)+x,Y=p.getY(i)+y,Z=p.getZ(i)+z
   const light=1+shade*(Math.sin(57*X+241*Z+Y*89)*.49+Math.sin(177*Z-80*Y)*.51)
   xyz.push(X,Y,Z);rgb.push(col.r*light,col.g*light,col.b*light)
   norm.push(n.getX(i),n.getY(i),n.getZ(i))
  }
 }
 function bake(parent){
  const g=new T.BufferGeometry()
  for(const [key,a] of [['position',xyz],['normal',norm],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(a,3))
  add(parent,g,paint);xyz=[];norm=[];rgb=[]
 }
 const box=(c,x,y,z,w,h,d,r)=>dab(new T.BoxGeometry(w,h,d),c,x,y,z,r)
 const peb=(c,x,y,z,r)=>dab(new T.IcosahedronGeometry(r,0).scale(1,.52,.79),c,x,y,z,[.21,rng()*pi,0],.25)
 function line(points,c,r){
  const spline=new T.CatmullRomCurve3(points.map(q=>V(...q)))
  dab(new T.TubeGeometry(spline,Math.max(points.length*2,4),r,5),c,0,0,0)
 }
 const seedRing=Array.from({length:100},(_,i)=>{
  const a=i*pi/50,v=t=>Math.sign(t)*Math.pow(Math.abs(t),.26)
  return [v(Math.cos(a))*(.57+rng()*.004),v(Math.sin(a))*(.283+rng()*.004)]
 })
 function rim(w,y,c,r){line([...seedRing,seedRing[0]].map(([x,z])=>[x*w,y,z*w]),c,r)}
 const edge=new T.Shape(seedRing.map(([x,z])=>new T.Vector2(x,-z)))
 dab(new T.ExtrudeGeometry(edge,{depth:.018,bevelEnabled:true,bevelSize:.006,bevelThickness:.005,bevelSegments:3}),0x6d3922,0,.005,0,[-half,0,0])
 rim(.999,.027,0xb37a49,.004)
 rim(.97,.028,0x3c231a,.002)
 rim(.957,.028,0xdbaa64,.0014)
 // Fine streaks in the grain of the larch.
 for(let i=0;i<132;i++){
  const z=rng()*.52-.26,x=rng()*.84-.49
  line([[x,.028,z],[x+.05,.028,z+.002],[x+.08+rng()*.09,.028,z-.002]],i%3?0x855030:0x51301c,.00062)
 }
 const ink=0x30201a,brass=0xe4b367
 for(let i=0;i<15;i++){
  const x=xAt(i),z=zAt(i)
  dab(new T.CylinderGeometry(.072,.073,.004,36),ink,x,.030,z)
  dab(new T.TorusGeometry(.071,.0013,5,36),0xb68548,x,.032,z,[half,0,0])
  for(let d=0;d<2;d++){
   if(d===0?i%5===4:i>=10)continue
   box(brass,x+dirs[d][0]*.074,.033,z+dirs[d][1]*.074,d?.006:.022,.002,d?.022:.006)
  }
 }
 // Branches of gold leaf engraved into the long edges of the board.
 for(const s of [-1,1])for(const side of [-1,1]){
  for(let j=0;j<13;j++){
   const x=side*(.034+j*.026),z=s*(.242+.003*Math.sin(.7*j))
   box(0xc89653,x,.029,z,.027,.001,.0018)
   for(const k of [-1,1])dab(new T.OctahedronGeometry(.0083).scale(1,.12,.43),j%2?brass:0xc38443,x,.029,z+k*.005,[0,side*k*.58,0])
  }
  box(brass,0,.029,s*.242,.013,.002,.013,[0,pi/4,0])
 }
 // Moss islands, switchbacks, fir trees and late summer flowers.
 const fire=mat(0xffcb6c),windows=mat(0x553520)
 for(const s of [-1,1]){
  const x=s*.456,z=-s*pitch
  peb(0x455e41,x,.029,z,.087)
  const foot=[[s*.36,.036,z],[s*.391,.042,z],[s*.42,.048,z+.021],[x,.052,z+.032]]
  line(foot,brass,.007)
  for(let j=0;j<88;j++){
   const a=j*.47,r=.034+rng()*.052,u=x+r*Math.cos(a)*.86,v=z+r*Math.sin(a)
   if(Math.abs(v-z)<.015&&s*u<.43)continue
   peb([0x466047,0x829443,0x586c35,0x998961,0xcd9859][j%5],u,.034+rng()*.008,v,.005+rng()*.014)
  }
  for(let j=0;j<9;j++){
   const u=s*(.406+(.5+.5*Math.sin(15*j))*.098),v=s*(.021+j*.023),r=.031+rng()*.019
   peb(j%2?0x627037:0x425333,u,.033,v,r)
   if(j%3===1)continue
   const h=.052+rng()*.088
   box(0x663921,u,.03+h*.23,v,.009,h*.45,.009)
   const leaves=j%4===0?[0xb0581d,0xe49339,0xf9bf56]:[0x1e423c,0x285b4a,0x41775a]
   for(let k=0;k<3;k++)dab(new T.ConeGeometry(h*(.29-k*.049),h*.56,9),leaves[k],u,.038+h*(.35+k*.21),v,[0,rng(),0],.17)
  }
  for(let j=0;j<43;j++){
   const u=s*(.389+.133*rng()),v=s*(rng()*.24-.02)
   peb(j%4?0x8c8542:0x8b8170,u,.033,v,.004+rng()*.011)
   if(j%3===0)peb(j%2?0xf7bf47:0xffefe3,u,.042,v,.004)
  }
 }

 // Miniature cutaways. A folded linen tent and a slate roof with a chimney.
 const campX=-.466,campZ=pitch-.013,houseX=.465,houseZ=-pitch-.003
 function roof(x,y,z,w,h,d,roofColor,face){
  const a=Math.atan2(h,w),span=Math.hypot(h,w)
  for(const side of [-1,1]){
   const r=[0,0,-side*a]
   box(roofColor,x+side*w*.5,y+h*.5,z,span,.007,d,r)
   for(const end of [-1,1])box(0x814921,x+side*w*.5,y+h*.5,z+end*d/2,span+.007,.007,.006,r)
  }
  const q=new T.BufferGeometry()
  q.setAttribute('position',new T.Float32BufferAttribute([-w,0,0,w,0,0,0,h,0],3))
  q.computeVertexNormals();dab(q,face,x,y,z+d/2-.003)
  box(0xa27141,x,y+h+.004,z,.008,.006,d+.015)
 }
 roof(campX,.052,campZ,.055,.081,.080,0xf2d3a0,0x50261a)
 for(const side of [-1,1])box(0xf2d09e,campX+side*.025,.085,campZ+.041,.015,.068,.006,[0,0,-side*.48])
 for(let j=0;j<9;j++){
  const a=j/9*2*pi
  peb(0x877367,-.417+.019*Math.cos(a),.05,.198+.018*Math.sin(a),.008)
 }
 add(root,new T.ConeGeometry(.014,.043,7),fire,-.417,.069,.198)
 box(0xc69b6d,houseX,.088,houseZ,.092,.078,.077)
 roof(houseX,.124,houseZ,.058,.046,.095,0x364348,0xc99865)
 for(const s of [-1,1]){
  box(0x6a3822,houseX+.029*s,.093,houseZ+.039,.024,.033,.004)
  add(root,new T.BoxGeometry(.017,.024,.006),windows,houseX+.029*s,.093,houseZ+.04)
  box(0x603525,houseX+.029*s,.093,houseZ+.044,.002,.025,.002)
  for(let j=1;j<5;j++){
   const u=j*.011
   box(0x54656c,houseX+s*u,.176-.80*u,houseZ,.003,.003,.096)
  }
 }
 box(0x58321c,houseX,.077,houseZ+.041,.020,.050,.005)
 box(0xa0785c,houseX+.027,.161,houseZ-.023,.018,.05,.018)
 box(0x494343,houseX+.027,.186,houseZ-.023,.024,.009,.024)
 bake(root)

 // Animated miniature campfire embers
 const emberMat=new T.MeshBasicMaterial({color:0xffbe55,toneMapped:false})
 const embers=Array.from({length:6},(_,i)=>({
  mesh:add(root,new T.SphereGeometry(.0028,6,6),emberMat,-.417,.072,.198),
  phase:i/6
 }))

 // Animated chimney smoke wisps (shown on win)
 const smokeTex=makeSmokeTex()
 const smokePuffs=Array.from({length:6},(_,i)=>{
  const s=new T.Sprite(new T.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,opacity:0}))
  s.position.set(houseX+.027,.192,houseZ-.023)
  root.add(s)
  return {s,phase:i/6}
 })

 // Brass hover / keyboard focus ring
 const focusRing=new T.Mesh(
  new T.TorusGeometry(.067,.0034,8,40),
  new T.MeshBasicMaterial({color:0xffe296,transparent:true,opacity:.88})
 )
 focusRing.rotation.x=half;focusRing.visible=false;root.add(focusRing)
 const hintRing=new T.Mesh(
  new T.TorusGeometry(.072,.0048,8,40),
  new T.MeshBasicMaterial({color:0xffc857,transparent:true,opacity:.92})
 )
 hintRing.rotation.x=half;hintRing.visible=false;root.add(hintRing)

 // Inlaid amber catches the light at each end. No additional scene lights.
 const glowShape=new T.CircleGeometry(.094,32)
 const falloff=new Float32Array(glowShape.attributes.position.count*3)
 falloff.fill(1,0,3)
 glowShape.setAttribute('color',new T.BufferAttribute(falloff,3))
 const halos=[]
 for(const [x,z] of [[-.417,.198],[houseX,houseZ+.044]]){
  const halo=add(root,glowShape,new T.MeshBasicMaterial({color:0xff933c,vertexColors:true,
   blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}),x,.105,z)
  halo.rotation.x=-half
  halos.push(halo)
 }
 const tiles=[],marker=mat(0xffe2aa)
 for(let i=0;i<15;i++){
  const turn=new T.Group()
  root.add(turn)
  turn.position.set(xAt(i),.032,zAt(i))
  // Polished faces with chipped edges and fine mica flecks.
  const face=[0x4c686e,0x394d57,0x465963,0x576871,0x3e565b][i%5]
  const outline=[]
  for(let j=0;j<28;j++){
   const a=j*pi/14,r=.060+rng()*.0028
   outline.push(new T.Vector2(Math.cos(a)*r,Math.sin(a)*r))
  }
  dab(new T.ExtrudeGeometry(new T.Shape(outline),{depth:.012,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2}),face,0,.005,0,[-half,0,0],.35)
  for(let j=0;j<25;j++){
   const a=rng()*pi*2,r=Math.sqrt(rng())*.057
   peb(j%3?0x789094:0x284149,r*Math.cos(a),.021,r*Math.sin(a),.0006+rng()*.0012)
  }
  bake(turn)
  const m=mat(0xffe8bf)
  const stripe=add(turn,new T.BufferGeometry(),m)
  const shadow=add(turn,new T.BufferGeometry(),mat(0x223336))
  const bead=add(turn,new T.SphereGeometry(.00665,12,8),m)
  const other=add(turn,bead.geometry,m)
  tiles.push({turn,x:xAt(i),z:zAt(i),stripe,shadow,bead,other,mark:m,hoverAmt:0})
 }
 ;[-1,1].forEach(s=>add(root,new T.BoxGeometry(.038,.006,.013),marker,s*.371,.044,-s*pitch))
 const amber=new T.Color(0xffb122),mint=new T.Color(0x66ffc8),pearl=new T.Color(0xffe9bd)

 function reset(){
  level=(level+1)%routes.length
  const route=routes[level]
  won=false;after=0;history=[];startSteps=[];hintIdx=-1;hintLeft=0
  for(const [j,i] of route.entries()){
   const q=tiles[i],dir=k=>[1,5,-1,-5].indexOf(k-i)
   const a=j===0?2:dir(route[j-1]),b=j===14?0:dir(route[j+1])
   const points=[vector(a,.073,.022)]
   if((a+2)%4!==b){
    points.push(vector(a,.032,.022),vector(a,.009,0).add(vector(b,.009,.022)),vector(b,.032,.022))
   }
   points.push(vector(b,.073,.022))
   const curve=new T.CatmullRomCurve3(points)
   for(const layer of [q.shadow,q.stripe]){
    layer.geometry.dispose()
    layer.geometry=new T.TubeGeometry(curve,20,layer===q.shadow?.010:.0068,8,false)
   }
   q.shadow.position.y=-.005
   q.bead.position.copy(vector(a,.073,.022))
   q.other.position.copy(vector(b,.073,.022))
   q.a=a;q.b=b
   const n=level?((j<2||j>12)?0:(j===2||j===12?1:Math.floor(rng()*4))):first[i]
   q.steps=-n;q.turn.rotation.y=n*half;q.lift=0
  }
  startSteps=tiles.map(q=>q.steps)
  trace()
  onChange?.()
 }
 function restart(){
  won=false;after=0;history=[];hintIdx=-1;hintLeft=0
  tiles.forEach((q,i)=>{q.steps=startSteps[i]??q.steps;q.lift=.5})
  trace()
  onChange?.()
 }
 function hint(){
  if(won)return false
  const route=routes[level]
  const next=route.find(i=>(tiles[i].steps&3)!==0)
  if(next===undefined)return false
  hintIdx=next;hintLeft=2.2;cursor=next
  sound('ceramic',.38,{pan:tiles[next].x*1.8})
  return true
 }
 function turnTile(idx){
  if(won||idx<0||idx>=tiles.length)return
  const q=tiles[idx]
  q.steps++;q.lift=1
  history.push(idx)
  sound('schist',.44,{pan:q.x*1.8,width:.32})
  trace()
  onChange?.()
 }
 function undo(){
  if(!history.length||won)return
  const idx=history.pop()
  const q=tiles[idx]
  q.steps--;q.lift=.7
  sound('schist',.34,{pan:q.x*1.8,width:.25})
  trace()
  onChange?.()
 }
 // Trace from both ends. Connected strokes carry amber or sage light.
 function trace(){
  for(const q of tiles)q.lit=0
  const trail=[]
  function follow(i,entry,lit,last,out){
   for(let k=0;k<15;k++){
    const q=tiles[i],a=(q.a+q.steps)&3,b=(q.b+q.steps)&3
    if(a!==entry&&b!==entry)return false
    const exit=a===entry?b:a
    q.lit=lit
    if(lit===1)trail.push(i)
    if(i===last&&exit===out)return true
    const x=i%5+dirs[exit][0],z=Math.floor(i/5)+dirs[exit][1]
    if(x<0||x>4||z<0||z>2)return false
    i=z*5+x;entry=(exit+2)&3
   }
   return false
  }
  won=follow(10,2,1,4,0)
  if(!won)follow(4,0,2,10,2)
  if(won){sound('success',.81);caption('Together',trail)}
 }
 function hover(x,z){
  if(won){hovered=-1;return}
  hovered=tiles.findIndex(tile=>Math.hypot(x-tile.x,z-tile.z+.015)<.074)
  if(hovered>=0)cursor=hovered
 }
 function down(id,x,z){
  if(won)return
  const idx=tiles.findIndex(tile=>Math.hypot(x-tile.x,z-tile.z+.015)<.077)
  if(idx<0)return
  cursor=idx
  turnTile(idx)
 }
 function key(k,on){
  if(!on)return
  if(k==='z'){undo();return}
  if(won)return
  if(cursor<0)cursor=10
  const col=cursor%5,row=Math.floor(cursor/5)
  if(k==='arrowleft'||k==='a')cursor=row*5+(col+4)%5
  else if(k==='arrowright'||k==='d')cursor=row*5+(col+1)%5
  else if(k==='arrowup'||k==='w')cursor=((row+2)%3)*5+col
  else if(k==='arrowdown'||k==='s')cursor=((row+1)%3)*5+col
  else if(k===' '||k==='enter')turnTile(cursor)
 }
 function tick(dt,t){
  if(won)after+=dt
  const blend=1-Math.exp(-dt*20)
  const activeIdx=won?-1:(hovered>=0?hovered:cursor)
  for(let i=0;i<tiles.length;i++){
   const q=tiles[i]
   q.lift=Math.max(0,q.lift-dt*3.8)
   const targetHover=i===activeIdx?1:0
   q.hoverAmt+=(targetHover-q.hoverAmt)*blend
   q.turn.rotation.y+=(-q.steps*half-q.turn.rotation.y)*blend
   q.turn.position.y=.032+.017*Math.sin(pi*q.lift)+.0055*q.hoverAmt
   q.turn.rotation.x=Math.sin(pi*q.lift)*.091
   const c=won||q.lit===1?amber:q.lit===2?mint:pearl
   q.mark.color.lerp(c,blend)
   q.mark.emissive.copy(q.mark.color)
   const power=won?1.08+.37*Math.cos(4*after-q.x*8):q.lit?.62:.073+.1*q.hoverAmt
   q.mark.emissiveIntensity+=(power-q.mark.emissiveIntensity)*blend
  }
  focusRing.visible=activeIdx>=0&&!won
  if(focusRing.visible){
   const q=tiles[activeIdx]
   focusRing.position.set(q.x,q.turn.position.y+.012,q.z)
   focusRing.material.opacity=.68+.22*Math.sin(t*5)
  }
  if(hintLeft>0&&!won&&hintIdx>=0){
   hintLeft=Math.max(0,hintLeft-dt)
   const q=tiles[hintIdx]
   hintRing.visible=true
   hintRing.position.set(q.x,q.turn.position.y+.015,q.z)
   const p=.96+.08*Math.sin(t*9)
   hintRing.scale.set(p,p,1)
   hintRing.material.opacity=Math.min(1,hintLeft)*(.72+.24*Math.sin(t*9))
  }else hintRing.visible=false
  marker.emissive.copy(amber);marker.emissiveIntensity=won?1.8:.24
  for(const halo of halos)halo.material.opacity=(won?.68:.19)+Math.sin(t*6)*.044
  windows.color.setHex(won?0xffe49d:0x553520)
  for(const m of [fire,windows]){
   m.emissive.copy(amber)
   m.emissiveIntensity=(won?1.83:m===fire?.53:.02)+(m===fire?.25:.05)*Math.sin(t*8)
  }
  // Rising campfire embers
  for(const e of embers){
   const f=(t*.55+e.phase)%1
   e.mesh.position.set(
    -.417+Math.sin(t*3.2+e.phase*18)*.013,
    .072+f*.095,
    .198+Math.cos(t*2.7+e.phase*14)*.013
   )
   e.mesh.scale.setScalar((1-f)*.9+.15)
  }
  // Rising baita chimney smoke once solved
  for(const p of smokePuffs){
   if(!won){p.s.visible=false;continue}
   p.s.visible=true
   const f=(after*.38+p.phase)%1
   p.s.position.set(
    houseX+.027+.025*f+Math.sin(t*2+p.phase*12)*.008,
    .192+.18*f,
    houseZ-.023+.01*Math.cos(t*1.6+p.phase*10)
   )
   const sz=.022+.055*f
   p.s.scale.set(sz,sz,1)
   p.s.material.opacity=Math.sin(f*pi)*.42
  }
 }
 reset()
 return {
  down,move(){},up(){},hover,key,tick,reset,restart,undo,hint,
  info:()=>({level:level+1,total:routes.length,moves:history.length,won})
 }
}
