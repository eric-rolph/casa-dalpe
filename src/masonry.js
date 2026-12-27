import * as T from 'three'
export const seams=[
  [0,-1.93,.458,.611],[0,1.018,1.744,.104],[0,1.87,2.712,.582],
  [1,2.202,1.975,.585],[2,.663,1.427,.604],[2,-1.178,4,.475],
  [3,1.781,1.427,.364],[3,-1.06,4.25,.415]
 ]

// At the beech house, expose the sound stone before pointing. The obstruction
// occupies the same bed as the lime and goes away with the work rig on exit.
export function prepareJoint({r,step},parent,at,depth,dir,scraper){
 const n=r.level
 scraper.visible=false
 if(n===0||n===4||n===6){
  const from=at(n===0?.31:.64,.065),to=from.clone().add(new T.Vector3(.21*depth*dir,-.15*depth,.16*depth))
  const shoot=r.group(from,parent)
  shoot.visible=false
  const flex=sapling(r,shoot,n)
  step({parent,mode:'place',from,to,surface:'gather',fx:'leaves',
   hint:n===0?'Pull the beech seedling out by its roots':n===4?'Lift the rooted shoot clear of the west wall':'Draw the roots out beside the shutter',
   move(p,delta){
    flex(p)
    shoot.position.lerpVectors(from,to,p)
    if(delta)shoot.position.add(delta)
    shoot.rotation.set(-.43*p,0,-dir*.6*p)
   }
  },()=>shoot.visible=true,()=>shoot.visible=false)
 }else if(n===1||n===3||n===5){
  // A short iron bar through the eye gives purchase as the threads emerge.
  const from=at(n===1?.5:.7,.101*Math.min(1,depth)),eye=r.group(from,parent)
  eye.visible=false
  const turns=n===1?1:n===3?1.5:1.25
  shutterEye(r,eye)
  eye.scale.setScalar(Math.min(1,depth))
  step({parent,mode:'turn',from,turns,surface:'steel',fx:'metal',
   hint:n===1?'Unscrew the rusty shutter eye':n===3?'Wind the old clothesline eye out of the stone':'Unthread the iron eye beneath the gable',
   move(p){
    eye.rotation.z=.49+Math.PI*2*turns*p
    eye.position.z=from.z+.089*p+.056*p**4
   }
  },()=>eye.visible=true,()=>eye.visible=false)
 }else{
  const tufts=mossBed(r,parent,at,n)
  let cleared=0
  step({parent,from:at(0),to:at(1),fx:'brush',
   hint:n===2?'Scrape the moss from above the window':'Scrape the gable joint clean of moss',
   move(p){
    scraper.position.copy(at(p,.026))
    scraper.rotation.set(.37,-dir*.55,0)
    while(cleared<tufts.length&&p>=tufts[cleared].u){
     const {m,u,base,spin}=tufts[cleared++]
     r.tween(.32+.17*spin,t=>{
      m.position.set(base.x+dir*(.018+.072*spin)*t,base.y-.63*t*t,base.z+(.08+.05*u)*t)
      m.rotation.set(spin*t*6,0,dir*t*(4+spin*6))
     },()=>m.visible=false)
    }
   }
  },()=>scraper.visible=true,()=>scraper.visible=false)
 }
}

// Sample the actual dressed faces once, in wall coordinates. The arrises
// vary with each stone, even along a nominally level course.
const beds=new WeakMap()
function fitBed(house,face,at,reach){
 const count=Math.ceil(2*reach/.012),half=20
 const samples=Array.from({length:count+1},(_,i)=>({
  p:at(i/count),front:new Float32Array(2*half+1).fill(-.012)
 }))
 const start=samples[0].p.x,dx=(samples[count].p.x-start)/count
 const height=samples[0].p.y
 const a=new T.Vector3(),b=a.clone(),c=a.clone()
 function local(p,attr,i){
   const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i)
   if(face===0)return p.set(x,y,z-2.8)
   if(face===1)return p.set(-x,y,-z-2.8)
   if(face===2)return p.set(z,y,-x-4)
   return p.set(-z,y,x-4)
 }
 for(const mesh of house.children){
  if(!/^[AB](base\d+)?\/schist$/.test(mesh.name))continue
  const attr=mesh.geometry.attributes.position
  for(let k=0;k<attr.count;k+=3){
   const y=attr.getY(k)
   if(y<height-.6||y>height+.6)continue
   local(a,attr,k);local(b,attr,k+1);local(c,attr,k+2)
   if(Math.max(a.z,b.z,c.z)<-.012||Math.min(a.z,b.z,c.z)>.055)continue
   const det=(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y)
   if(det<1e-9)continue
   const l=(a.x-start)/dx,m=(b.x-start)/dx,n=(c.x-start)/dx
   const lo=Math.max(0,Math.ceil(Math.min(l,m,n))),hi=Math.min(count,Math.floor(Math.max(l,m,n)))
   for(let i=lo;i<=hi;i++){
    const {p,front}=samples[i],x=p.x-a.x
    for(let j=-half;j<=half;j++){
     const y=p.y+j*.0025-a.y
     const u=(x*(c.y-a.y)-y*(c.x-a.x))/det,v=((b.x-a.x)*y-(b.y-a.y)*x)/det
     if(u<0||v<0||u+v>1)continue
     const z=a.z+(b.z-a.z)*u+(c.z-a.z)*v
     if(z<.055)front[half+j]=Math.max(z,front[half+j])
    }
   }
  }
 }
 for(const s of samples){
   const f=s.front
   let sum=0,shift=0
   // Weight the floor of the recess. Limit drift at vertical joints.
   for(let j=-12;j<=12;j++){
    const weight=Math.max(0,.003-f[half+j])*(1-(j/13)**2)
    sum+=weight;shift+=weight*j*.0025
   }
   s.dy=shift/(.005+sum)
   const low=Math.max(...f.subarray(0,13)),high=Math.max(...f.subarray(28))
   s.z=Math.max(-.002,.7*Math.min(low,high)+.3*Math.max(low,high))
 }
 const smooth=samples.map((s,i)=>{
   const left=samples[i-1]||s,right=samples[i+1]||s
   return [(left.dy+2*s.dy+right.dy)/4,(left.z+2*s.z+right.z)/4]
 })
 return (t,z=.027)=>{
   const q=clamp(t)*count,i=Math.min(count-1,Math.floor(q)),a=smooth[i],b=smooth[i+1]
   const p=at(t,z)
   p.y+=a[0]+(b[0]-a[0])*(q-i)
   p.z+=a[1]+(b[1]-a[1])*(q-i)-.018
   return p
 }
}
// One profile drives both the moving blade and the cured lime left in place.
export function jointProfile(level,house){
 const [face,center,height,reach]=seams[level],dir=level%2?-1:1
 const at=(t,z=.027)=>{
   const x=center+(2*t-1)*reach*dir
   const y=height+(height>=3.5?0:.019*Math.sin(x*3.9+height*10)+.01*Math.cos(x*6.52-height*5.13))
   return new T.Vector3(x,y,z)
 }
 if(!house)return at
 if(!beds.has(house))beds.set(house,[])
 return beds.get(house)[level]??=fitBed(house,face,at,reach)
}
export function wedges(scene){
 const stone=new T.MeshStandardMaterial({color:0x9f9b94,...schistSurface(scene,"A")})
 const chips=[]
 const map=aggregate()
 const lime=new T.MeshStandardMaterial({color:0x504c44,map,bumpMap:map,bumpScale:.0019,vertexColors:true,roughness:.86})
 for(const id of ['A','B']){
  const house=scene.getObjectByName('Baita '+id)
  seams.forEach(([face,x,y,reach],level)=>{
   const job=(level+(id==='B'?2:0))%5
   const root=new T.Group()
   root.position.set(...[[0,0,2.8],[0,0,-2.8],[-4,0,0],[4,0,0]][face])
   root.rotation.y=[0,Math.PI,-Math.PI/2,Math.PI/2][face]
   const at=jointProfile(level,house)
   const joint=new T.Mesh(jointGeometry(at,reach,level%2?-1:1,job,true).flat,lime)
   joint.name='Finished lime '+id+(level+1)
   joint.receiveShadow=true;joint.position.z=-.024 // behind the faces, never level with them
   root.add(joint)
   if(job===1||job===2){
     const chip=new T.Mesh(schistChock(reach,at),stone)
     chip.position.copy(at(.46,-.002))
     chip.receiveShadow=chip.castShadow=true
     root.add(chip)
   }
   house.add(root);chips.push({root,id,level})
  })
 }
 return (cabin,n)=>{for(const {root,id,level} of chips)if(cabin===id)root.visible=n>level}
}


// Draw the two tool passes from the same wall-space profile. The blade lays
// down a rounded ridge, then compacts the face while leaving its edges intact.
const clamp=t=>Math.max(0,Math.min(1,t))
const noise=(a,b=0)=>{const t=Math.sin(a*127.1+b*311.7)*43758.5453;return t-Math.floor(t)}
let grit
export function aggregate(){
 if(grit)return grit
 const n=256,pixels=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=4*(i+n*j),s=noise(i,j),grain=noise(i>>1,j>>1)
  const tone=.70+.26*(s-.5)+.16*(noise(i>>3,j>>3)-.5)
    +(grain<.054?-.35:grain>.936?.18:0)+(s<.06?-.28:0)
  pixels[k]=pixels[k+1]=pixels[k+2]=Math.round(255*clamp(tone))
  pixels[k+3]=255
 }
 grit=new T.DataTexture(pixels,n,n)
 grit.wrapS=grit.wrapT=T.RepeatWrapping
 grit.magFilter=T.LinearFilter;grit.minFilter=T.LinearMipmapLinearFilter
 grit.generateMipmaps=true;grit.anisotropy=4;grit.needsUpdate=true
 return grit
}
function jointGeometry(at,reach,dir,job,finished=false){
 const count=Math.max(78,Math.ceil(2*reach/.004)),rows=18,stride=6*rows
 const wet=[],dry=[],uv=[],tints=[],idx=[]
 const chock=job===1||job===2
 for(let i=0;i<=count;i++){
  const u=i/count,{x,y,z:surface}=at(u,.018),end=clamp(Math.min(u,1-u)*12)
  const seat=chock?clamp(2.6-Math.abs(u-.46)*reach*5/chockWidth(reach)):0
  const bulk=.0017*Math.sin(73*x)+.0011*Math.sin(169*x+1)+.0022*Math.sin(19*x)
  const center=y+bulk*.43
  for(let j=0;j<=rows;j++){
   const k=i*(rows+1)+j,t=2*j/rows-1,d=Math.abs(t)
   const chip=noise(i,t>0?5:9)-.5
   const spread=.022+bulk*.71+.005*seat+.0021*Math.sin(43*x+t*1.8)+.004*chip
   const h=t*spread*(.08+.92*end)
   const speck=noise(i,j)-.5
   const run=Math.sin(32*t+1.5*Math.sin(x*37))+.6*Math.cos(t*13+x*18)
   const rim=d**6,graze=(.00087*run+.00115*speck)*(1-.52*rim)
   const z=surface+.007+bulk*.41-.032*rim-.022*(1-end)-.009*seat*(1-d*d)
   if(!finished)wet.push(x,center+h,z+.003*(1-d*d)+graze)
   dry.push(x,center+h*1.048,z-.0095*(1-rim)+.23*graze+(job===3?-.24*h:0))
   uv.push(x*6.4,(center+h)*6.4)
   const shade=(.96+.15*speck+.054*run+bulk*15)*(1-.52*rim)*(1-.31*(1-end))
   tints.push(shade,shade*.985,shade*.95)
   if(i&&j){
    const a=k-rows-2,b=k-1,c=k,d=a+1
    if(dir>0)idx.push(a,b,c,a,c,d)
    else idx.push(a,c,b,a,d,c)
   }
  }
 }
 function panel(pos){
  const g=new T.BufferGeometry()
  for(const [key,values,size] of [['position',pos,3],['color',tints,3],['uv',uv,2]])
   g.setAttribute(key,new T.Float32BufferAttribute(values,size))
  g.setIndex(idx);g.computeVertexNormals()
  return g
 }
 return {flat:panel(dry),raised:finished?null:panel(wet),count,stride}
}
export function pointing(r,parent,at,reach,dir,job){
 const {flat,raised,count,stride}=jointGeometry(at,reach,dir,job)
 const map=aggregate()
 for(const [geometry,color,roughness] of [[raised,0x8f8572,.55],[flat,0x9c927e,.76]]){
   geometry.setDrawRange(0,0)
   const material=r.mat(color,{map,bumpMap:map,bumpScale:.0019,vertexColors:true,roughness})
   r.mesh(geometry,material,[0,0,0],parent)
 }
 return (u,returning=false)=>{
  const cut=stride*Math.round(count*clamp(u))
  raised.setDrawRange(0,cut)
  flat.setDrawRange(cut,returning?count*stride-cut:0)
 }
}

// The loose and installed chock use the same mineral maps as the house.
export function schistSurface(scene,id){
 const ref=scene.getObjectByName(id+'wall/schist')?.material
 return {map:ref?.map||null,normalMap:ref?.normalMap||null,vertexColors:true,roughness:.86}
}

// Extrude a broken section through a stack of thin cleavage planes. The
// changing depth at each layer gives the fine dark faults a real shadow.
function chockWidth(span){return Math.min(.083,span*.49)}
export function schistChock(span,at,center=.46){
 const w=chockWidth(span),height=.014,seed=span*41.5
 const origin=at?.(center),length=at?at(1).x-at(0).x:1
 const pos=[],colors=[],uv=[],idx=[]
 const bands=[[-1,.006,.53],[-.81,.022,.83],[-.63,.028,.92],[-.46,.025,.57],
  [-.41,.028,.88],[-.12,.029,.98],[.01,.026,.48],[.08,.029,1.31],
  [.27,.028,.89],[.56,.026,1.07],[.65,.023,.71],[.85,.021,.96],[1,.009,1.13]]
 const cols=26
 for(let j=0;j<bands.length;j++){
  const [h,z,tone]=bands[j],edge=Math.abs(h)
  for(let i=0;i<=cols;i++){
   const a=i/cols,b=a*2-1,spall=Math.abs(b)**8
   const x=w*(b*(1-(b>0?.1:.235)*edge**3)+.085*h+.038*(noise(j,seed)-.5)*spall)
   const bed=at?.(center+x/length)
   const y=height*(h*(.81+.29*b)+.077*Math.sin(x*58+seed)+.07*(noise(i,seed)-.5))+(bed?bed.y-origin.y:0)
   const depth=z-.013*spall+.0018*(noise(i,j)-.5)+x*.018+(bed?bed.z-origin.z:0)
   const t=tone*(.74+.46*noise(i,j+seed))*(1-.27*spall)
   pos.push(x,y,depth);colors.push(t*.92,t,t*1.07)
   uv.push(.843+x*.63,.643+y*.63)
   const k=i+j*(cols+1),l=k-cols-1
   if(i&&j)idx.push(l-1,l,k,l-1,k,k-1)
  }
 }
 // Taper the hidden end into the socket. Keep the back and all edge
 // strips closed so that the stone also reads correctly in the pincers.
 const ring=[]
 for(let i=0;i<cols;i++)ring.push(i)
 for(let j=0;j<bands.length-1;j++)ring.push((j+1)*(cols+1)-1)
 for(let i=cols;i>0;i--)ring.push((bands.length-1)*(cols+1)+i)
 for(let j=bands.length-1;j>0;j--)ring.push(j*(cols+1))
 const start=pos.length/3,last=start+ring.length
 ring.forEach((k,i)=>{
  const x=pos[k*3]*.77,y=pos[k*3+1]*.49
  pos.push(x,y,-.045+.003*Math.sin(i*1.34))
  uv.push(.843+x*.63,.623+y*.63);colors.push(.38,.39,.38)
  const j=(i+1)%ring.length
  idx.push(k,start+i,start+j,k,start+j,ring[j],last,start+j,start+i)
 })
 pos.push(0,0,-.047);uv.push(.843,.623);colors.push(.43,.44,.42)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}

// Paired ribs, a folded midline and a fine wavy edge are cut into the
// surface. The second side stays visible as the root ball tips forward.
function beechBlade(seed){
 const pos=[],colors=[],idx=[],cols=10,rows=32
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=j/rows,v=i/cols*2-1,d=Math.abs(v)
  const ripple=Math.cos((u-d*.083)*Math.PI*14)
  const width=.025*(.025+Math.sin(Math.PI*u)**.71)*(1.12-.31*u+.044*ripple)
  const x=width*v+.004*Math.sin(u*4+seed)*u
  const z=.012*Math.sin(3.3*u)-width*(.39*d+.024*ripple)+.006*u*v
  pos.push(x,u*.101,z)
  const rib=Math.max(0,ripple)**5
  const t=(.65+.33*u+.18*noise(i,j+seed)+.17*rib+.14*d*d)*(v<0?.82:1)
  colors.push(t*(i===5?1.62:1),t*(i===5?1.19:1),t*.86)
  const k=i+j*(cols+1),l=k-cols-1
  if(i&&j)idx.push(l-1,l,k,l-1,k,k-1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}

function sapling(r,shoot,n){
 const bark=r.mat(0x685037),roots=r.mat(0x58442e)
 const foliage=[0x658246,0x9ca94b,0x557734,0x769336].map(c=>r.mat(c,{side:T.DoubleSide,vertexColors:true}))
 const blades=[]
 const fork=new T.Vector3(-.008,.025,.009)
 r.rod(bark,[0,0,-.047],fork,.008,.005,shoot,7)
 for(let i=0;i<4;i++){
  const a=(i-1.55)*.72+.28*(noise(i,n)-.5)
  const tip=new T.Vector3(Math.sin(a)*.202,Math.cos(a)*(.165+.048*noise(i,3)),.03+.056*noise(i,6))
  const bend=fork.clone().lerp(tip,.55);bend.y-=.012;bend.z+=.011
  r.rod(bark,fork,bend,.0048,.0031,shoot,7)
  r.rod(bark,bend,tip,.0032,.0016,shoot,7)
  for(let j=0;j<4;j++){
   const seed=4*i+j+n*23,angle=a+(j===3?0:(j%2?1:-1)*(1.1+.39*noise(seed)))
   const base=j?bend.clone().lerp(tip,(j-1)*.5):fork.clone().lerp(bend,.52)
   const leaf=r.mesh(beechBlade(seed),foliage[(i+2*j+(j===3?1:0))%4],base,shoot)
   const size=.62+.41*noise(seed,4)
   leaf.scale.set(size*(.86+.3*noise(seed,19)),size,size)
   leaf.rotation.set(.76*noise(seed,2)-.24,1.37*noise(seed,3)-.68,-angle,'ZXY')
   blades.push({leaf,angle,seed})
  }
  const root=new T.Vector3(Math.sin(a)*.072,-.008-.019*noise(i,n),-.106-.042*noise(i,5))
  const mid=root.clone().multiplyScalar(.52);mid.y+=.014
  r.rod(roots,[0,0,-.019],mid,.006,.004,shoot,6)
  r.rod(roots,mid,root,.004,.0012,shoot,6)
  for(let k=0;k<3;k++){
   const foot=mid.clone().lerp(root,k*.31)
   r.rod(roots,foot,foot.clone().add(new T.Vector3(.022*Math.sin(k*3+i),-.021-.024*noise(i,k),-.021)),.0016,.0004,shoot,5)
  }
 }
 return p=>{for(const {leaf,angle,seed} of blades)leaf.rotation.z=-angle+.165*Math.sin(12*p+seed)*Math.sin(p*Math.PI)}
}

// A mat peels in uneven strips. In each strip, dark compact growth hugs
// the joint and the surface carries a broken fringe of tiny raised shoots.
function mossBed(r,parent,at,n){
 const greens=r.mat(0xffffff,{side:T.DoubleSide,vertexColors:true,roughness:.97})
 const tufts=[]
 const length=at(0).distanceTo(at(1))
 let start=.035
 while(start<.95){
  const seed=tufts.length+n*71
  const end=Math.min(.975,start+(.028+.054*noise(seed))/length)
  const u=(start+end)/2,base=at(u,.024)
  const pos=[],tints=[],idx=[]
  const rand=i=>noise(seed,i)
  function tuft(t){
   const mound=clamp(.62+.31*Math.sin(t*22+n)+.24*Math.cos(51*t)+.17*Math.sin(t*114))
   const size=(.18+.82*mound)*clamp(Math.min(t,1-t)*10)
   const c=at(t,.019+.014*size).sub(base)
   c.y+=Math.sin(t*58)*.006
   return {c,size}
  }
  for(let i=0;i<48;i++){
   const v=rand(i*7),{c,size}=tuft(start+v*(end-start))
   const h=(.009+.018*rand(i*7+1))*size
   const x=c.x,y=c.y+(rand(i*7+2)-.5)*h*1.62,z=c.z+.009*rand(i*7+3)
   const col=new T.Color(0x405027).lerp(new T.Color(0x929339),rand(i*7+4)*.92)
   function point(a,b,d,t){
    pos.push(x+a,y+b,z+d)
    tints.push(col.r*t,col.g*t,col.b*t)
   }
   const k=pos.length/3,w=.004+h*.49
   point(-w,-h*.26,-.013,.29);point(w*.24,-h*.68,-.013,.28)
   point(w*.76,h*.26,-.014,.6);point(-w*.22,h*.72,-.014,.66);point(0,0,h*.23,.84)
   for(let j=0;j<4;j++)idx.push(k+j,k+(j+1)%4,k+4)
   for(let j=0;j<8;j++){
    const q=pos.length/3,a=rand(812+i*8+j)*6.28
    const dx=Math.sin(a)*w,dz=Math.cos(a)*h*.61
    point(dx-.002,dz,.001,.47);point(dx+.002,dz,.002,.57)
    point(dx*1.68,dz*1.98+.008*rand(q),h*.47+.005,1.05+.75*rand(q+12))
    idx.push(q,q+1,q+2)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  g.setIndex(idx);g.computeVertexNormals()
  const m=r.mesh(g,greens,base,parent)
  tufts.push({m,u,base,spin:rand(301)})
  start=end
 }
 return tufts
}

function shutterEye(r,eye){
 const map=aggregate()
 const iron=r.mat(0x615853,{metalness:.57,roughness:.54,map,bumpMap:map,bumpScale:.00075})
 const rust=r.mat(0x8b492d,{map,bumpMap:map,bumpScale:.0011,metalness:.29,roughness:.77})
 r.rod(rust,[0,0,-.158],[0,0,-.033],.007,.014,eye)
 const points=Array.from({length:145},(_,i)=>{
  const a=i*Math.PI/9,rad=.009+.004*i/144
  return new T.Vector3(rad*Math.cos(a),rad*Math.sin(a),-.151+i*.00062)
 })
 r.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),144,.0023,5),iron,[0,0,0],eye)
 const loop=new T.TorusGeometry(.044,.0116,16,70),colors=[]
 const p=loop.attributes.position
 for(let i=0;i<p.count;i++){
  const a=i%71%70,b=Math.floor(i/71)%16
  const patina=noise(a>>2,b>>1)*.52+noise(a,b)*.48
  const col=new T.Color(0x443c36).lerp(new T.Color(0xcc6d39),patina**1.6)
  if(patina>.89)col.lerp(new T.Color(0xc9ab82),.45)
  colors.push(col.r,col.g,col.b)
  p.setZ(i,p.getZ(i)+.0023*(noise(a,b)-.5))
 }
 loop.setAttribute('color',new T.Float32BufferAttribute(colors,3));loop.computeVertexNormals()
 const oxides=r.mat(0xffffff,{map,bumpMap:map,bumpScale:.00084,metalness:.27,roughness:.69,vertexColors:true})
 r.mesh(loop,oxides,[0,0,0],eye).rotation.y=Math.PI/2
 r.rod(iron,[-.098,0,0],[.19,0,0],.008,.013,eye)
 const wood=r.wood(0xa6683d),brass=r.mat(0xc79a5d,{metalness:.61,roughness:.47,map})
 r.rod(wood,[.088,0,0],[.181,0,0],.019,.024,eye)
 r.rod(wood,[.181,0,0],[.197,0,0],.024,.019,eye)
 r.rod(brass,[.079,0,0],[.101,0,0],.02,.02,eye)
 r.rod(brass,[.192,0,0],[.199,0,0],.021,.018,eye)
 for(let j=0;j<2;j++)r.rod(iron,[.084+j*.012,0,0],[.086+j*.012,0,0],.0203,.0203,eye)
}
