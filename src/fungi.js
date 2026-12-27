import * as T from 'three'

// All profiles are in millimetres, from the ground up, then from beneath
// the cap around the lip to its crown. Shelves grow away from wood along +Z.
const {sin, cos, PI, abs} = Math, tau = 2 * PI
const vec = (...v) => new T.Vector3(...v)
const cream = 0xefe0c3, ivory = 0xfff5e1, buff = 0xc8a982

// A shared tile of fine pigment, soft bruising and tiny pale flecks.
// Coordinates follow the cut surface without a seam on the cap.
function cuticle(){
 const n=128, data=new Uint8Array(n*n*4)
 let seed=2346
 const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 const field=Float32Array.from({length:n*n},()=>rand()-.5)
 function grain(x,y,span){
  const a=Math.floor(x/span), b=Math.floor(y/span), u=x/span-a, v=y/span-b
  const get=(i,j)=>field[i%(n/span)+n*(j%(n/span))]
  return (get(a,b)*(1-u)+get(a+1,b)*u)*(1-v)+(get(a,b+1)*(1-u)+get(a+1,b+1)*u)*v
 }
 for(let i=0;i<n*n;i++){
  const x=i%n,y=Math.floor(i/n)
  const stain=grain(x,y,4)+.72*grain(x,y,16)
  const l=225+44*field[i]+58*stain+(rand()<.028?-52:0)
  data.set([Math.min(255,l+4),Math.min(255,l),Math.min(255,l-5),255],i*4)
 }
 const tile=new T.DataTexture(data,n,n)
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tile.magFilter=T.LinearFilter
 tile.minFilter=T.LinearMipmapLinearFilter
 tile.generateMipmaps=true
 tile.needsUpdate=true
 return tile
}
const map=cuticle()
const matte = new T.MeshStandardMaterial({map,vertexColors:true, roughness:.82})
const satin = new T.MeshStandardMaterial({map,vertexColors:true, roughness:.47})

// A single indexed mesh includes even the pore walls and the little teeth.
export function fungus(name, slot=0){
 const positions=[], colors=[], faces=[], uv=[]
 let seed = 3477 + slot*1337 + name.length*293
 const rand = () => (seed = Math.imul(1664525,seed)+1013904223 >>> 0) / 4294967296
 const phase = slot*2.4 + rand(), lean = sin(phase)*7
 const tint = .92+.16*rand()
 const point = (v,c,f=1) => {
  positions.push(v.x,v.y,v.z)
  uv.push((v.x+.42*v.y)/69,(v.z-.68*v.y)/69)
  const color = new T.Color(c).multiplyScalar(f*tint*(.91+rand()*.18))
  colors.push(color.r,color.g,color.b)
  return positions.length/3-1
 }
 const at = i => vec().fromArray(positions,i*3)
 function quad(a,b,c,d){
  if(a!==b) faces.push(a,b,c)
  if(c!==d) faces.push(a,c,d)
 }

 // A displaced centre in each patch carves the tubular surface or grows
 // a pointed, downward-facing tooth. Shared edges keep the surface closed.
 function profile(rows,n,shape){
  let last
  for(const [r,y,col,detail] of rows){
   const ring=[]
   for(let i=0;i<(r?n:1);i++){
    const a=tau*i/n
    const [p,b=1]=shape(r,y,a,i,detail)
    ring.push(point(p,col,b))
   }
   if(last) for(let i=0;i<n;i++){
    const j=(i+1)%n, a=last[i%last.length], b=last[j%last.length]
    const c=ring[j%ring.length], d=ring[i%ring.length]
    if(detail==='teeth'||detail==='pores'){
     const tooth = detail==='teeth'
     const m=at(a).lerp(at(c),.4+rand()*.2).lerp(at(b).lerp(at(d),.5),.48)
     m.y+=tooth ? -3-rand()*5 : 1.4+rand()
     const k=point(m,tooth?ivory:0x76512e)
     faces.push(a,b,k,b,c,k,c,d,k,d,a,k)
    }else quad(a,b,c,d)
   }
   last=ring
  }
 }

 // The alternating bands on Leccinum carry russet scabers. The paler
 // Boletus stem swells at the foot and has a finer net at its neck.
 function stem(height,width,shift,base=0xa88461,neck=cream,bulge=1,texture=''){
  const rows=[[0,0,base]]
  for(let i=0;i<=8;i++){
   const t=i/8
   const r=width*(1.05-.22*t+(bulge-1)*sin(PI*t**.66)+.18*t**6-(i===0?.23:0))
   rows.push([r,t*height,new T.Color(base).lerp(new T.Color(neck),1-(1-t)**2)])
  }
  rows.push([0,height,neck])
  profile(rows,24,(r,y,a,i)=>{
   const t=y/height, stria=sin(a*7+phase+2*t)+.5*cos(4*a+t)
   const d=r*(1+.036*stria)
   const net=texture==='net'&&(i+Math.round(t*8))%2===0
   const spot=texture==='flecks'&&rand()<.28
   const b=(.78+.24*sin(t*PI)+.08*stria)*(net?1.25:spot?.29:1)
   return [vec(d*sin(a)+shift*t+3*sin(PI*t)*cos(phase),y,d*cos(a)+3*sin(t*PI)),b]
  })
 }

 const porcini=name==='Porcini', bolete=name==='Boletes', velvet=name==='Velvet shanks'
 const dryad=name==='Dryad’s saddle'||name==="Dryad's saddle"
 const oyster=name==='Oyster mushrooms', shelf=dryad||oyster
 const milk=name==='Saffron milk caps'
 const gold=name==='Golden chanterelles', trumpet=name==='Chanterelles'
 const tooth=name==='Hedgehog mushrooms', fluted=gold||trumpet
 const shift=shelf?0:lean
 function cap(rows,radius,n=44){
  const wave=fluted?1:tooth?.64:shelf?.5:.18
  const breadth=.91+rand()*.12, tilt=cos(phase)*.085
  const shape=(r,y,a,i,detail)=>{
   const t=r/radius, lobe=sin(3*a+phase)+.48*cos(5*a-phase)+.32*sin(9*a+phase)
   const d=r*(1+wave*.13*lobe+.028*sin(2*a+phase)+.014*sin(7*a+phase))
   const x=sin(a)*d*breadth, z=cos(a)*d
   // Short folds fork where the marginal circumference grows.
   const gill=detail==='fold'||detail==='gill'
   const ridge=gill&&(i%(detail==='fold'&&t<.54?4:2)===0)
   const fold=ridge?(detail==='fold'?2.6:1.7)*(.8+.24*sin(a*15+phase)):0
   const rise=t*t*wave*(lobe*8+sin(a*2-phase)*5.5+sin(13*a)*1.4)+x*tilt
   const p=vec(x+shift,y+rise-fold,z)
   if(shelf){
    p.z=d*.68+z*.86
    p.x*=1-.15*cos(a)
    p.y+=.09*p.z
   }
   return [p,gill?(ridge?1.12:.61):1+.11*sin(.16*x+.08*z+phase)+.085*cos(.17*z-.03*x)]
  }
  profile(rows,n,shape)
  if(!dryad) return
  // Overlapping arcs of umber scales, increasing in size toward the rim.
  for(let k=0;k<6;k++){
   const count=9+k*4
   for(let i=0;i<count;i++){
    const a=(i+rand()*.62+k*.5)*tau/count, r=14+k*10+rand()*7
    const sample=(dr,da,h,c)=>{
     const u=r+dr
     return point(shape(u,44+.28*u+h,a+da/r)[0],c)
    }
    const size=2.2+k*.52+rand()*2, brown=rand()<.5?0x693316:0x874523
    const base=sample(-6,0,.4,0xbb7843), tip=sample(5,0,1.4,brown)
    const right=sample(1+rand()*3,size,.9,brown), left=sample(1+rand()*3,-size,.9,brown)
    faces.push(base,tip,right, base,left,tip)
   }
  }
 }

 // Adjacent faces of an icosphere define irregular, mostly hexagonal
 // cells. Their common rims enclose either a deep pit or a raised wart.
 function cells(morel){
  const sphere=new T.IcosahedronGeometry(1,morel?3:6)
  const grid=sphere.attributes.position, cells=new Map(), corners=[]
  function surface(v,offset){
   const {x,y,z}=v
   const lump=sin(6*x+phase)*cos(4*z+2*y)+.48*sin(9*y+3*x)
   const r=(morel?24-6*y:35)+lump*(morel?1.8:4)+offset
   return morel ? vec(lean+x*r+4*y,86+y*(43+offset+1.7*lump),z*r*.91)
                : vec(x*r*1.12,y*r*.88,z*r*.94)
  }
  for(let i=0;i<grid.count;i+=3){
   const centre=vec()
   for(let j=0;j<3;j++){
    const v=vec().fromBufferAttribute(grid,i+j)
    const key=v.toArray().map(x=>Math.round(x*1e4)).join(',')
    if(!cells.has(key)) cells.set(key,{v,around:[]})
    cells.get(key).around.push(corners.length)
    centre.add(v)
   }
   const jitter=morel?.28:.11
   const v=centre.add(vec(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(jitter)).normalize()
   corners.push({v,id:point(surface(v,0),morel?0xd9ad69:0x211613)})
  }
  sphere.dispose()
  for(const {v,around} of cells.values()){
   const u=vec().crossVectors(v,abs(v.y)>.9?vec(1,0,0):vec(0,1,0)).normalize()
   const w=vec().crossVectors(v,u)
   const angle=i=>Math.atan2(corners[i].v.dot(w),corners[i].v.dot(u))
   around.sort((a,b)=>angle(a)-angle(b))
   const tip=point(surface(v,morel?-6-rand()*2:1.7+rand()*2),morel?0x251408:0x554038)
   const rim=around.map(i=>corners[i].id)
   const inner=morel&&around.map(i=>point(surface(corners[i].v.clone().lerp(v,.28).normalize(),-2.4),0x79451d))
   for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length
    if(morel) quad(rim[i],rim[j],inner[j],inner[i])
    faces.push((inner||rim)[i],(inner||rim)[j],tip)
   }
  }
 }

 // A longitudinal slice of Boletus edulis. The cut face cups away
 // from the drying surface. The dark skin survives along the top arc.
 function dried(){
  const sections=[
   [-45,0,0x512918],[-44,10,0x63311b],[-41,20,0xa06232],[-37,28,buff],
   [-31,35,0xe8c595],[-23,39,0xe8c595],[-18,40,0xc39659],[-14,39,0xa0793e],
   [-11,35,0x91682b],[-10,18,0xb18550],[-8,12,0xe4bf8b],[2,12,cream],
   [12,14,cream],[22,16,0xd8ac75],[32,17,0xe2ba89],[40,14,buff],[44,10,0x905637],[45,0,0x794422]
  ]
  profile(sections.map(([z,r,c])=>[r,z,c]),32,(r,z,a)=>{
   const x=sin(a)*r
   const y=.005*x*x+.002*z*z+1.6*sin(x*.24+z*.18+phase)-2.5*Math.tanh(6*cos(a))
   return [vec(x+3*sin(z*.09+phase),y,z+.9*sin(.44*x+phase)),.88+.16*cos(x*1.4+phase)]
  })
 }

 if(name==='Morels'){
  // https://www.first-nature.com/fungi/morchella-esculenta.php
  stem(55,12,lean,buff,ivory,1.18)
  cells(true)
 }else if(name==='Summer truffle'){
  // https://www.first-nature.com/fungi/tuber-aestivum.php
  cells(false)
 }else if(name==='Dried porcini'){
  dried()
 }else if(porcini||bolete){
  // https://www.first-nature.com/fungi/boletus-edulis.php
  // https://www.first-nature.com/fungi/leccinum-aurantiacum.php
  const skin=porcini?0x844221:0xb94a1e, lip=porcini?0xbd7c46:0xe7772e
  const pores=porcini?0xd9ce89:0xe2d3b6
  const h=porcini?76:100
  stem(h+5,porcini?21:14,lean,buff,cream,porcini?1.35:1.08,porcini?'net':'flecks')
  cap([[0,h+2,buff],[19,h,buff],[27,h-4,pores,'pores'],[34,h-6,pores,'pores'],
   [41,h-6,pores,'pores'],[48,h-5,pores,'pores'],[55,h-3,pores,'pores'],
   [60,h-1,cream],[63,h,lip],[64,h+4,lip],[63,h+11,skin],[58,h+21,skin],
   [50,h+29,skin],[40,h+35,skin],[28,h+39,skin],[15,h+41,skin],[0,h+42,skin]],64,44)
 }else if(fluted){
  // Autumn yellowfoot and the thicker golden summer species both
  // have forked folds. Only the yellowfoot has a hollow trumpet.
  // https://www.first-nature.com/fungi/cantharellus-tubaeformis.php
  // https://www.first-nature.com/fungi/cantharellus-cibarius.php
  const skin=gold?0xf69a13:0x9f622b, vein=gold?0xffc34a:0xe0ba78
  const r=gold?51:36
  stem(54,gold?9:6,lean,0xb97619,0xffc546)
  cap([[0,53,vein],[gold?8:5,42,vein],[r*.26,52,vein,'fold'],[r*.45,62,vein,'fold'],
   [r*.63,69,vein,'fold'],[r*.8,74,vein,'fold'],[r*.95,76,vein,'fold'],
   [r,78,gold?0xffca55:0xeeb457],[r*.96,81,skin],[r*.8,81,skin],[r*.58,78,skin],
   [r*.35,73,skin],[r*.15,66,skin],[0,gold?64:54,gold?0xb9600d:0x44240b]],r,88)
 }else if(milk){
  // Lactarius deliciosus and its cousin under larch. A shallow funnel with an
  // inrolled rim, carrot orange in darker rings, green where it was bruised.
  // https://www.first-nature.com/fungi/lactarius-deliciosus.php
  stem(47,12,lean,0xc9743a,0xe59a58,1,'flecks')
  cap([[0,44,0xe08a3f],[11,38,0xe08a3f],[17,41,0xe48b3c,'gill'],[26,45,0xe07f33,'gill'],
   [36,48,0xdb792f,'gill'],[44,49,0xe08a40,'gill'],[48,48,0xd98a4c],[51,51,0xe0a066],
   [50,56,0xd27430],[45,58.5,0xda8745],[40,57.5,0xc66c33],[34,55.5,0xd8813f],[28,53,0xc16b34],
   [21,50,0xcf7a3c],[14,47,0xa67d48],[7,44.6,0xba6e36],[0,44,0x9a5f31]],51,64)
 }else if(tooth){
  // https://www.first-nature.com/fungi/hydnum-repandum.php
  stem(66,13,lean,buff,ivory)
  cap([[0,58,buff],[12,51,cream],[18,56,cream,'teeth'],[25,59,cream,'teeth'],
   [32,60,cream,'teeth'],[39,59,cream,'teeth'],[46,58,cream,'teeth'],
   [51,58,0xeabd8b],[53,62,0xefbe80],[50,69,0xeab47b],[39,76,0xe6ac73],
   [25,79,0xe6af79],[14,77,0xde9d5a],[0,74,0xce8f57]],53)
 }else if(dryad){
  // https://www.first-nature.com/fungi/polyporus-squamosus.php
  stem(39,15,0,0x362519,buff)
  cap([[0,34,buff],[12,29,cream],[21,32,cream,'pores'],[31,36,cream,'pores'],
   [41,40,cream,'pores'],[51,45,cream,'pores'],[61,50,cream,'pores'],[71,55,cream,'pores'],
   [78,61,cream],[79,64,0xeab776],[74,64.72,0xd8a25c],[56,59.68,0xd39851],
   [38,54.64,0xc88b47],[20,49.6,0xa76831],[0,44,0x794529]],79,40)
 }else if(oyster){
  // https://www.first-nature.com/fungi/pleurotus-ostreatus.php
  stem(27,10,0,buff,ivory)
  cap([[0,20,buff],[9,14,cream],[16,21,cream,'gill'],[28,28,ivory,'gill'],
   [42,33,ivory,'gill'],[54,33,ivory,'gill'],[61,30,cream,'gill'],[64,31,0xcfc5b5],
   [65,34,0xaaa094],[60,40,0x8d8680],[48,45,0x797573],[32,46,0x756d68],
   [19,42,0x72685f],[0,37,0x6c5b4d]],65,80)
 }else if(velvet){
  // https://www.mushroomexpert.com/flammulina_velutipes.html
  stem(53,5,lean,0x231416,0x7e4220,1.1)
  cap([[0,49,buff],[5,47,0xe6af75],[10,45,cream,'gill'],[17,44,cream,'gill'],
   [23,44,cream,'gill'],[27,46,0xf1a235],[28,48,0xe99625],[26,54,0xd6690c],
   [20,59,0xc04b0a],[12,61,0xa63407],[0,62,0x9c320a]],28,64)
 }else{
  // Spring mushroom, Calocybe gambosa. Crowded gills, a rolled lip and
  // short stout stem. https://www.first-nature.com/fungi/calocybe-gambosa.php
  stem(52,14,lean,buff,ivory,1.1)
  cap([[0,50,cream],[13,46,cream],[18,48,cream,'gill'],[26,44,ivory,'gill'],
   [34,42,ivory,'gill'],[42,43,cream,'gill'],[46,42,cream],[50,45,ivory],
   [51,51,ivory],[48,60,cream],[40,68,cream],[29,72,0xe8d1aa],[14,74,0xe1c39a],
   [0,75,0xdcbf97]],51,84)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(faces)
 geometry.computeBoundingBox()
 geometry.translate(0,-geometry.boundingBox.min.y,0)
 const size=.001*(.91+rand()*.15)
 geometry.scale(size,size*(.93+rand()*.14),size)
 geometry.computeVertexNormals()
 const fruit=new T.Group()
 fruit.name=name
 const body=new T.Mesh(geometry,velvet||porcini?satin:matte)
 body.castShadow=body.receiveShadow=true
 fruit.add(body)
 return fruit
}
