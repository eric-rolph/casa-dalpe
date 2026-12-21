// Dry-stacked beola, larch joinery and hand-cut lose. Units are metres.
import * as T from 'three'
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const mul=(a,k)=>a.map(v=>v*k)
const minus=(a,b)=>plus(a,b,-1)
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const norm=a=>mul(a,1/(Math.hypot(...a)||1))
const frame=(o,u=X,v=Y,w=cross(u,v))=>(x=0,y=0,z=0)=>[
 o[0]+u[0]*x+v[0]*y+w[0]*z,o[1]+u[1]*x+v[1]*y+w[1]*z,o[2]+u[2]*x+v[2]*y+w[2]*z]
const identity=frame([0,0,0])
const colours={}
function tint(c,k=1){
 let col=typeof c==='number'?(colours[c]??=new T.Color(c).toArray()):c
 return k===1?col:mul(col,k)
}
let textures={}
function material(name){
 let options={vertexColors:true,roughness:.88}
 if(name==='glow')return new T.MeshBasicMaterial({vertexColors:true})
 if(name==='glass')return new T.MeshStandardMaterial({...options,transparent:true,opacity:.33,depthWrite:false,roughness:.17,metalness:.06})
 if(['larch','schist'].includes(name)){
  const texture=(key)=>{
    if(!textures[key]){
     const map=new T.TextureLoader().load('./assets/'+key+'.webp')
     map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
     if(!key.endsWith('-n'))map.colorSpace=T.SRGBColorSpace
     textures[key]=map
    }
    return textures[key]
  }
  options.map=texture(name)
  options.normalMap=texture(name+'-n')
  options.normalScale=new T.Vector2(.73,.73)
 }
 if(name==='iron')Object.assign(options,{metalness:.38,roughness:.55})
 return new T.MeshStandardMaterial(options)
}
// Every material / advancement track becomes one draw, regardless of stone count.
class Batch {
 constructor(){this.p=[];this.c=[];this.uv=[];this.steps=[]}
 tri(a,b,c,color,ua,va,ub,vb,uc,vc){
  this.p.push(...a,...b,...c)
  this.c.push(...color,...color,...color)
  this.uv.push(ua,va,ub,vb,uc,vc)
 }
 face(a,b,c,d,col,u,v,w,h){
  this.tri(a,b,c,col,u,v,u+w,v,u+w,v+h)
  this.tri(a,c,d,col,u,v,u+w,v+h,u,v+h)
 }
 finish(group,mat,name){
  const geo=new T.BufferGeometry()
  for(const [key,arr,n] of [['position',this.p,3],['color',this.c,3],['uv',this.uv,2]])
   geo.setAttribute(key,new T.Float32BufferAttribute(arr,n))
  geo.computeVertexNormals()
  this.c=this.p=this.uv=null
  const mesh=new T.Mesh(geo,mat)
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=!mat.isMeshBasicMaterial
  group.add(mesh)
  return mesh
 }
}
export function house({scene,x,y,z,angle,id,block}){
 const root=new T.Group();root.name='Baita '+id
 scene.add(root);root.position.set(x,y,z);root.rotation.y=angle
 const A=id==='A'
 let seed=A?469:851
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const r=(a,b)=>a+(b-a)*rand(),pick=L=>L[Math.floor(rand()*L.length)]
 const all={}
 let track='',step=0
 function phase(key='',n=0){track=key;step=n}
 function batch(type){
  const id=track+'/'+type,b=all[id]??=new Batch()
  if(step&&b.steps.length<step)while(b.steps.length<step)b.steps.push(b.p.length/3)
  return b
 }
 const oak=0x976744,grey=0x8c7c69,pine=0xc99563,fresh=0xe6ac73,old=0x6f4d38,coal=0x373434,brass=0xa66e36
 const wood=()=>tint(pick([oak,grey,old,0x96694c]),r(.85,1.18))
 const rock=()=>tint(pick([0xb9ad98,0xcec2a7,0x9f9787,0xc4b092,0xb8a897,0xcebe9d,0xbbb1a4,0xbba689,0xbeb5a5,0x958d80,0xafa58d]),r(.82,1.16))
 const slate=()=>tint(pick([0x83898b,0x9c9a8d,0xa8a596,0x858886,0x767e80,0x92948c]),r(.82,1.12))
 let F=identity
 // Axial bar with aligned grain and facet bevels. Optional polygonal roundwood.
 function bar(a,b,w,h,color,type='larch',sides=0,up=Y){
  const buf=batch(type),dir=minus(b,a),L=Math.hypot(...dir),u=norm(dir)
  if(Math.abs(u[0]*up[0]+u[1]*up[1]+u[2]*up[2])>.998)up=Z
  const q=norm(cross(u,up)),v=cross(q,u),G=frame(a,u,v,q),col=tint(color),iw=w/2,ih=h/2
  const t=Math.min(.009,h*.10,w*.10)
  let corners
  if(sides>0)corners=Array.from({length:sides},(_,i)=>[ih*Math.cos(i*Math.PI*2/sides),iw*Math.sin(i*Math.PI*2/sides)])
  else if(sides===-1||w<.045||h<.045)corners=[[-ih,-iw],[ih,-iw],[ih,iw],[-ih,iw]]
  else corners=[[-ih+t,-iw],[ih-t,-iw],[ih,-iw+t],[ih,iw-t],[ih-t,iw],[-ih+t,iw],[-ih,iw-t],[-ih,-iw+t]]
  const lo=corners.map(p=>G(0,...p)),hi=corners.map(p=>G(L,...p)),s=rand(),m=rand()
  for(let i=0;i<corners.length;i++){
   const j=(i+1)%corners.length
   const b0=corners[i],b1=corners[j],len=Math.hypot(b1[0]-b0[0],b1[1]-b0[1])
   buf.face(lo[j],hi[j],hi[i],lo[i],col,s,m+i*.125,L*.48,len*.54)
   if(i>0&&j){
    buf.tri(lo[0],lo[j],lo[i],col,s,m,s+b1[0],m+b1[1],s+b0[0],m+b0[1])
    buf.tri(hi[0],hi[i],hi[j],col,s,m,s+b0[0],m+b0[1],s+b1[0],m+b1[1])
   }
  }
 }
 function box(x,y,z,w,h,d,c,type='larch',s=0){
  if(h>w&&h>d)bar(F(x,y-h/2,z),F(x,y+h/2,z),w,d,c,type,s,minus(F(0,0,1),F()))
  else if(d>w)bar(F(x,y,z-d/2),F(x,y,z+d/2),w,h,c,type,s,minus(F(0,1),F()))
  else bar(F(x-w/2,y,z),F(x+w/2,y,z),d,h,c,type,s,minus(F(0,1),F()))
 }
 function pole(a,b,d,c,type='larch',n=9){bar(F(...a),F(...b),d,d,c,type,n)}
 // Hammer-dressed polygon slab, tapering from broken arris to irregular face.
 function stone(x,y,z,w,h,d,c,tile=false,bed=null){
  const buf=batch('schist'),a=w/2,b=h/2,l=Math.min(a,b),bev=Math.min(d*.26,l*.19),s=rand(),t=rand()
  // Reserve the deepest spalls for a few edges rather than cutting every block alike.
  const cw=()=>r(.09,bed&&rand()<.14?.94:.46)*l,ch=()=>r(.11,bed&&rand()<.14?.76:.41)*l
  const rough=()=>r(-.071,.072)*l
  const ring=[[-a+cw(),-b+rough()],[a-cw(),-b+rough()],[a+rough(),-b+ch()],[a+rough(),b-ch()],[a-cw(),b+rough()],[-a+cw(),b+rough()],[-a+rough(),b-ch()],[-a+rough(),-b+ch()]]
  const outer=tile?[ring[0],ring[1],ring[2],[a,b],[-a,b],ring[7]]:ring
  const back=[],mid=[],top=[],uv=[]
  const warp=(u,v)=>{
   if(!bed)return y+v
   const f=(v+y-bed[0])/(bed[1]-bed[0])
   return y+v+(1-f)*bedShift(x+u,bed[0])+f*bedShift(x+u,bed[1])
  }
  for(const [u,v] of outer){
   const f=u*(1-bev/a),g=v*(1-bev/b),k=r(-.35,.35)*bev
   back.push(F(x+u,warp(u,v),z-d/2))
   mid.push(F(x+u,warp(u,v),z+d/2-bev+k))
   top.push(F(x+f,warp(f,g),z+d/2+k))
   uv.push(tile?[s+f*.49,t+g*.95+f*(s-.5)*.24]:[s+f*.63,t+g*.63])
  }
  const col=tint(c),shade=tint(c,.59),side=tint(c,tile?.56:.79)
  // Expose a second cleavage plane along the rough lower edge of each lose.
  // The common line around the two corners keeps the broken lip watertight.
  const split=tile&&back.map((p,i)=>plus(p,minus(mid[i],p),.40+t*.20))
  for(let i=0;i<outer.length;i++){
   let j=(i+1)%outer.length
   const len=Math.hypot(outer[i][0]-outer[j][0],outer[i][1]-outer[j][1])
   if(tile&&(i<2||!j)){
    buf.face(back[i],back[j],split[j],split[i],tint(col,.37),s,t,len*.56,d*.37)
    buf.face(split[i],split[j],mid[j],mid[i],tint(col,.76),s,t+.11,len*.56,d*.59)
   }else buf.face(back[i],back[j],mid[j],mid[i],side,s,t,len*.56,d*.63)
   buf.face(mid[i],mid[j],top[j],top[i],tile?tint(col,1.22):col,s,t,len*.56,bev*.76)
   if(i>0&&j){
    buf.tri(top[0],top[i],top[j],col,...uv[0],...uv[i],...uv[j])
    buf.tri(back[0],back[j],back[i],shade,...uv[0],...uv[j],...uv[i])
   }
  }
 }


 const walls=[
  frame([0,0,2.8]),frame([0,0,-2.8],[-1,0,0],Y),
  frame([-4,0,0],Z,Y),frame([4,0,0],[0,0,-1],Y)
 ]
 const wallParts=[]
 function jambs(cx,sill,height,width,door=false){
  // Recessed jambs, paired pegged lintels and a relieved architrave.
  const top=sill+height
  for(const k of [-1,1]){
   const xx=cx+k*(width/2-.061)
   box(xx,sill+height*.5,-.215,.125,height,.48,wood())
   for(const yy of [sill+.22,top-.22])pole([xx,yy,.01],[xx,yy,.046],.039,coal,'iron')
  }
  box(cx,top-.075,-.218,width+.32,.16,.58,wood())
  for(const k of [-1,1])pole([cx+k*width*.49,top-.086,.06],[cx+k*width*.49,top-.086,.091],.039,0x4b3425)
  if(door){
   stone(0,.075,.07,width+.34,.17,1.02,rock())
   box(0,top+.198,.077,.72,.254,.076,old)
   // A hand-cut sun for Casa del Sole, a beech sprig for Casa del Faggio.
   const cut=(a,b)=>pole([a[0],top+.198+a[1],.119],[b[0],top+.198+b[1],.119],.011,0xd3ac6d,'larch',5)
   for(let j=0;j<8;j++){
    let a=j*Math.PI/4
    if(A)cut([.023*Math.cos(a),.023*Math.sin(a)],[.094*Math.cos(a),.094*Math.sin(a)])
    else if(j===0)cut([0,-.094],[0,.096])
   }
   if(!A)for(let k=0;k<4;k++)for(let s of [-1,1])cut([0,.038*k-.069],[s*(.093-.016*k),.038*k-.028])
   // The original mason's date is incised into each lintel.
   const digits=A?['bc','abcdefg','abc','acdfg']:['bc','abcdefg','acdfg','abcdfg']
   digits.forEach((digit,i)=>{
     const pts=[[0,0],[1,0],[1,1],[1,2],[0,2],[0,1]]
     for(let letter of digit){
       const j=letter.charCodeAt(0)-97
       const pt=([x,y])=>[(i-1.5)*.079+(x-.5)*.049,top-.071+(.96-y)*.043,.078]
       pole(pt(pts[j===6?5:j]),pt(pts[j===6?2:(j+1)%6]),.008,0xd9b076,'larch',5)
     }
   })
   for(const side of [-1,1]){
    pole([.127*side,top+.198,.119],[.292*side,top+.198,.119],.012,pine)
    for(const yy of [-1,1])for(let j=0;j<4;j++)
     pole([side*(.15+j*.036),top+.198,.119],[side*(.198+j*.036),top+.198+yy*.038,.119],.012,pine,'larch',4)
   }
   return
  }
  box(cx,sill+.048,-.174,width+.18,.1,.743,0xc3b49f,'schist')
  const inner=width-.25,ih=height-.245
  box(cx,sill+.093+ih/2,-.213,inner,ih,.043,0x708995,'glass',-1)
  box(cx,sill+.093+ih/2,-.213,.065,ih,.128,wood())
  // Crocheted linen softens the sill and catches candlelight after dark.
  for(const side of [-1,1])for(let j=0;j<7;j++){
   const topX=cx+side*(inner*.471-.053*j),bottomX=cx+side*(inner*.471-.026*j)
   const z=-.327+(j%2)*.032
   bar(F(bottomX,sill+.116,z),F(topX,top-.1,z),.027,.065,tint(0xffdfae,.73+.12*(j%2)),'plain',-1,minus(F(1),F()))
   bar(F(bottomX,sill+.194,z+.015),F(bottomX+side*.031,sill+.194,z+.023),.019,.018,0xa14431,'plain',-1)
  }
  candle(cx-.157,sill+.103,-.309)
  for(let j=1;j<=2;j++)box(cx,sill+.093+ih*j/3,-.21,inner,.035,.091,wood())
  for(const k of [-1,1]){
   for(const yPos of [sill+.123,top-.19])box(cx+k*inner*.25,yPos,-.211,inner*.5,.043,.08,old)
   // Glints reflected in the old glass.
   for(let j=0;j<3;j++){
    let yy=sill+.1+ih*(j+.91)/3
    box(cx+k*inner*.25,yy,-.189,inner*.46,.008,.004,0xbdbca1,'plain')
   }
   // Reclaimed plank shutters, held back on blacksmith pintles.
   const sw=width*.458,xx=cx+k*(width*.5+sw*.52)
   const stain=A?0x936747:0x627d76
   for(let j=-2;j<=2;j++)box(xx+sw*.2*j,sill+height*.5,.094,sw*.192,height-.17,.058,tint(stain,r(.72,1.20)))
   for(const j of [-1,1]){
    const yy=sill+height*.5+(height*.5-.247)*j
    box(xx,yy,.137,sw,.084,.044,tint(stain,.78))
    box(xx-k*sw*.164,yy,.164,sw*.718,.038,.012,coal,'iron')
    for(let u=0;u<3;u++)pole([xx-k*sw*(.41-.26*u),yy,.161],[xx-k*sw*(.41-.26*u),yy,.182],.023,0x776248,'iron',6)
    pole([xx-k*sw*.52,yy-.061,.143],[xx-k*sw*.52,yy+.061,.143],.039,coal,'iron')
   }
   bar(F(xx-k*sw*.43,sill+.301,.136),F(xx+k*sw*.43,top-.301,.136),.034,.07,tint(stain,.83))
  }
 }
 // Continuous irregular bed joints. The openings retain level sills and lintels.
 const heights=[0,.295,.458,.774,1,1.25,1.427,1.744,1.975,2.293,2.5,2.712,3.045,3.236,3.5]
 function bedShift(x,y){
   if(y<=0||y===1||y===1.25||y===2.5||y>=3.5)return 0
   return .019*Math.sin(x*3.9+y*10)+.01*Math.cos(x*6.52-y*5.13)
 }
 // Quoins are single stones spanning both faces. Each following course reverses
 // the header and stretcher, tying the gable to the long wall at all four ends.
 const bonds=new Map()
 for(let j=-2;j<14;j++)for(const sx of [-1,1])for(const sz of [-1,1]){
  const lo=heights[j]??j*.25,hi=heights[j+1]??(j+1)*.25
  const longX=(j+2)%2===0
  const wx=longX?r(.657,.812):r(.398,.452),wz=longX?r(.403,.451):r(.678,.938)
  bonds.set([j,sx,sz].join(),[wx,wz])
  const cx=(4-wx*.5)*sx,cz=(2.8-wz*.5)*sz
  // Inset bedding behind the stone hides daylight in the arrises.
  box(cx, (lo+hi)/2,cz,wx-.025,hi-lo+.005,wz-.025,0x716352,'schist',-1)
  const cxFace=cx+sx*.021,czFace=cz+sz*.021
  const w=wx*.5+.016,d=wz*.5+.016,h=hi-lo
  const cut=()=>r(.024,.073)+(rand()<.11?.045:0)
  // Counterclockwise viewed from above.
  const outline=[[-w+cut(),-d],[-w,-d+cut()],[-w,d-cut()],[-w+cut(),d],[w-cut(),d],[w,d-cut()],[w,-d+cut()],[w-cut(),-d]]
  const col=tint(rock(),j<0?.48:j===0?.63:j===1?.84:j===13?.74:1.123)
  const bevel=r(.016,.033),u=rand(),v=rand()
  const buf=batch('schist')
  const rings=[.005,.005+bevel,h-.006-bevel,h-.006].map((y,k)=>outline.map(([x,z])=>{
    const inset=k===0||k===3?bevel:0
    return [cxFace+x*(1-inset/w)+r(-.006,.006),lo+y+r(-.005,.005),czFace+z*(1-inset/d)+r(-.006,.006)]
  }))
  for(let i=0;i<8;i++){
   const next=(i+1)%8
   const len=Math.hypot(...minus(rings[1][i],rings[1][next]))
   for(let k=0;k<3;k++){
     const c=k===0?tint(col,.79):col
     buf.face(rings[k][i],rings[k][next],rings[k+1][next],rings[k+1][i],c,u,v+k*.03,len*.64,(k===1?h-2*bevel:bevel)*.64)
   }
   if(i>0&&next){
    for(let k of [0,3]){
      const ring=rings[k],a=ring[0],b=ring[k?i:next],c=ring[k?next:i]
      buf.tri(a,b,c,col,a[0]*.62,a[2]*.62,b[0]*.62,b[2]*.62,c[0]*.62,c[2]*.62)
    }
   }
  }
 }
 function course(a,b,lo,hi,shade,winEdge=false){
  if(b-a<.043)return
  const h=hi-lo
  wallParts.push([F,a,b,lo,hi])
  box((a+b)/2,(lo+hi)/2,-.218,b-a+.006,h+.009,.309,tint(0x6a6150,shade),'schist',-1)
  while(b-a>.002){
   let width=r(.25,.854)
   if(winEdge)width=r(.32,.841)
   if(b-a-width<.19)width=b-a
   const depth=r(.428,.492),c=tint(rock(),shade)
   const chip=h>.211&&width>.313&&rand()<.218
   if(chip){
    const split=r(.23,.71)*h
    stone(a+width/2,lo+split/2,-.217,width-.013,split-.011,depth,c,false,[lo,hi])
    stone(a+width/2,lo+(h+split)/2,-.217,width-.017,h-split-.009,r(.42,.49),tint(rock(),shade),false,[lo,hi])
   }else{
    stone(a+width/2,(lo+hi)*.5,-.217,width-.011,h-.015,depth,c,false,[lo,hi])
   }
   a+=width;winEdge=false
  }
 }
 const pitch=.687,peak=5.52,eave=3.5
 for(let i=0;i<4;i++){
  F=walls[i]
  const front=i===0,side=i>=2
  const intervals=front?[[-4.05,-.79],[.79,4.05]]:side?[[-2.41,2.41]]:[[-4,4]]
  for(const [a,b] of intervals){
   const p=F(a,0,.043),q=F(b,0,-.485)
   block(Math.min(p[0],q[0]),Math.min(p[2],q[2]),Math.max(p[0],q[0]),Math.max(p[2],q[2]))
  }
  const openings=front?[[-3.005,-1.755,4,10],[1.755,3.005,4,10],[-.88,.88,0,10]]:
   i===1?[[-.65,.65,5,10]]:i===3?[[-.63,.63,4,10]]:[]
  if(front)jambs(0,0,2.5,1.76,true)
  for(const [a,b,l,h] of openings)if(l)jambs((a+b)*.5,l*.25,(h-l)*.25,b-a)
  for(let j=-2;j<14;j++){
   const lo=heights[j]??j*.25,hi=heights[j+1]??(j+1)*.25
   function endpoint(sign){
    const [xx,,zz]=F(sign)
    const bond=bonds.get([j,Math.sign(xx),Math.sign(zz)].join())
    return sign*(side?2.8-bond[1]:4-bond[0])
   }
   let start=endpoint(-1),end=endpoint(1)
   const shade=[.42,.63,.84,.98][j]??(j<0?.36:j>=13?.51:j===12?.76:1)
   const gaps=openings.filter(([a,b,l,h])=>j>=l&&j<h).sort((a,b)=>a[0]-b[0])
   for(const [a,b] of gaps){
    course(start,a,lo,hi,shade,true)
    start=b
   }
   course(start,end,lo,hi,shade,true)
  }
  if(!side){
   box(0,3.58,-.165,8.29,.19,.33,wood())
   for(let j=-4;j<=4;j++)box(j*.93,3.403,-.154,.146,.187,.661,wood())
  }else{
   for(let j=0;j<8;j++){
    const y=3.5+j*.25,b=(peak-y-.114)/pitch
    if(j>=1&&j<5){
     course(-b,-.41,y,y+.25,.74);course(.41,b,y,y+.25,.74)
    }else course(-b,b,y,y+.25,.72)
   }
   box(0,4.25,-.21,.84,1.01,.2,0x282523,'plain')
   for(const s of [-1,1]){
    box(.37*s,4.25,-.16,.114,1.02,.45,wood())
    box(0,4.25+.504*s,-.16,1.106,.138,.52,wood())
    box(.14*s,4.25,-.01,.026,.93,.035,coal,'iron')
   }
   box(0,3.53,-.044,.78,.16,.2,old)
   for(const sign of [-1,1])bar(F(0,5.427,.031),F(sign*2.831,3.48,.031),.162,.124,wood())
  }
 }
 // Repoint joints in contiguous sections. Keep the stone proud of the lime.
 wallParts.sort((a,b)=>walls.indexOf(a[0])-walls.indexOf(b[0])||a[3]-b[3])
 wallParts.forEach(([f,a,b,l,h],i)=>{
  phase('wall',Math.floor(i*8/wallParts.length)+1); F=f
  box((a+b)*.5,(l+h)*.5,-.219,b-a-.004,h-l,.414,0xd0c2a9,'schist',-1)
 })
 phase();F=identity


 // Principal purlins, ridge and wall plates carry every roof segment.
 const span=4.42,ct=1/Math.hypot(1,pitch),st=pitch*ct,rise=3.354/ct
 box(0,peak-.095,0,span*2,.221,.237,wood())
 for(const s of [-1,1]){
  box(0,peak-1.586*pitch-.104,1.586*s,span*2,.213,.219,wood())
  for(const g of [-1,1]){
   const hinge=g*4.26
   bar([hinge,peak-.097,0],[hinge,peak-3.397*pitch-.097,s*3.397],.159,.204,old)
  }
 }
 const gapStart=A?-3.422:1.939,gapEnd=A?.831:3.119
 const roofParts=[]
 for(let s of [1,-1]){
  F=frame([0,peak,0],[s,0,0],[0,st,-ct*s])
  for(let j=-5;j<=5;j++){
   const px=j*.836
   const isFresh=s===1&&px>=gapStart-.31&&px<=gapEnd+.31
   const col=isFresh?tint(fresh,r(.93,1.146)):wood()
   box(px,-rise*.49,.08,.145,rise*1.04,.177,col)
   box(px,-rise+.004,.156,.093,.147,.037,tint(col,.58))
   for(let k=0;k<8;k++)pole([px,-k*.463-.22,.166],[px,-k*.463-.22,.194],.027,coal,'iron',6)
  }
  const rows=16,stepLen=rise/rows
  for(let j=0;j<rows;j++){
   const y=-rise+stepLen*(j+.382)
   if(j%2===0||j===rows-1)box(0,y,.183,span*2,.08,.058,j%4===0&&s===1?pine:wood())
   let left=-span+(j%2===0?-.083:0)
   while(left<span-.005){
    let wid=r(.303,.516)
    if(span-left-wid<.198)wid=span-left
    const center=left+wid/2
    roofParts.push({f:F,x:center,y,wid,stepLen,hole:s===1&&center>gapStart&&center<gapEnd&&(A||j<6)})
    left+=wid
   }
  }
 }
 // A single slate course includes a thin bed beneath the shaped faces.
 const missing=roofParts.filter(q=>q.hole).sort((a,b)=>a.y-b.y||(A?a.x-b.x:b.x-a.x))
 for(let k=0;k<2;k++){
  const parts=k?missing:roofParts.filter(q=>!q.hole)
  parts.forEach(({f,x,y,wid,stepLen},i)=>{
   if(k)phase('roof',Math.floor(i*8/missing.length)+1)
   F=f
   box(x,y,.219,wid+.002,stepLen+.003,.043,0x514c44,'schist',-1)
   // Tuck the narrow edge under the next row.
   F=frame(f(x,y,.265+r(-.004,.004)),minus(f(1),f()),
     norm(minus(f(0,1,-.11),f())))
   stone(0,r(-.011,.008),0,wid-.006,stepLen+r(.035,.102),r(.052,.076),slate(),true)
  })
  phase()
 }
 // The ridge bedding bears directly on the timber. Paired stones run down
 // both slopes, bridging the setback of the top course even above open bays.
 F=identity
 box(0,peak+.163,0,span*2+.048,.33,.214,0x6e685c,'schist')
 for(const s of [-1,1]){
   F=frame([0,peak+.249,.173*s],[s,0,0],[0,st,-ct*s])
   let left=-span-.052
   while(left<span){
     let w=r(.388,.603)
     if(span-left-w<.216)w=span+.052-left
     stone(left+w*.5,0,0,w+.002,r(.526,.552),r(.093,.108),slate(),true)
     left+=w
   }
 }
 F=identity
 for(let j=0;j<8;j++){
  phase('beam',j+1)
  const at=-3.341+.835*j
  box(at,3.479,0,.149,.187,5.82,pine)
  for(let k of [-1,1]){
   bar([at+.076,3.457,k*1.618],[at+.076,4.358,k*1.511],.077,.131,fresh)
   bar([at-.076,3.439,k*2.224],[at-.076,4.305,k*1.535],.078,.122,pine)
  }
 }
 phase()
 // Half-round rain troughs with open top, tie rings and a fall to the right.
 for(let side of [1,-1]){
  F=frame([0,0,0],[side,0,0],Y)
  const cy=x=>3.295-.012*x
  for(let j=-5;j<=5;j++){
    const x=j*.836
    bar(F(x,3.245,3.22),F(x,cy(x)-.101,3.591),.043,.045,coal,'iron')
    bar(F(x,cy(x)-.101,3.591),F(x,cy(x)+.049,3.619),.045,.042,coal,'iron')
  }
  for(let j=0;j<8;j++){
   if(side===1)phase('gutter',j+1)
   const a=-4.49+j*1.1225,b=a+1.123
   for(let k=0;k<7;k++){
    const t=(k-3)*.443,off=-Math.cos(t)*.087,d=3.503+Math.sin(t)*.087
    const c=side===1?tint(fresh,r(.75,1)):wood()
    bar(F(a,cy(a)+off,d),F(b,cy(b)+off,d),.046,.037,c,'larch',-1,[0,Math.cos(t),-side*Math.sin(t)])
   }
   pole([b-.062,cy(b)-.09,3.399],[b-.062,cy(b)-.09,3.605],.019,coal,'iron',6)
  }
  phase()
 }
 F=identity
 // Stone chimney, stout drip cap and miniature stone-roofed smoke hood.
 const hx=-2.88,hz=-1.9,extra=A?6:7,boost=extra*.197
 for(let k=0;k<8+extra;k++){
  const h=4.154+.197*k
  for(let side of [-1,1]){
   const f=k%2===0
   stone(hx+(f?side*.181:0),h,hz+(f?0:side*.181),f?.37:.736,.201,f?.729:.364,tint(rock(),1.14))
  }
 }
 F=frame([0,boost,0])
 stone(hx,5.644,hz,.791,.079,.759,slate())
 stone(hx,5.714,hz,.841,.086,.854,slate())
 for(let a of [-1,1])for(let b of [-1,1])box(hx+.272*a,5.952,hz+.272*b,.135,.405,.135,0xb2a791,'schist')
 for(let side of [-1,1]){

  // Reorient the cap so both upper surfaces are exterior.
  F=frame([hx+.214*side,6.204+boost,hz],[0,0,side],[side*.892,-.452,0])
  for(let j=-1;j<=1;j++)stone(j*.305,0,0,.32,.603,.081,slate(),true)
 }
 F=identity
 box(hx,6.335+boost,hz,.116,.082,.953,0x80796a,'schist')


 // Birch scaffold lashed by hand with two sets of cross braces.
 const scaffold=new T.Group()
 if(A){
  scaffold.name='Side scaffold '+id
  root.add(scaffold)
  phase('scaffold')
  F=walls[2]
  block(-5.51,-2.226,-4.075,2.223,scaffold)
  block(-5.49,2.19,-4.52,3.117,scaffold)
  const bays=[-2.121,0,2.121]
  const birch=0xc8bca6
  for(let x of bays)for(let z of [.244,1.309]){
    const h=3.372+r(-.071,.138)
    pole([x,-.39,z],[x,h,z],.118,birch,'schist')
    pole([x,h-.003,z],[x,h+.014,z],.104,pine)
    for(let i=0;i<18;i++){
     const y=r(.08,h-.04),a=r(.6,2.3)
     pole([x+.059*Math.cos(a),y,z+.059*Math.sin(a)],[x+.059*Math.cos(a+.68),y-.011,z+.059*Math.sin(a+.68)],.012,old,'larch',4)
    }
    for(let level of [.434,1.825,3.104]){
      for(let j=-2;j<=2;j++)pole([x-.143,level+.022*j,z-.046],[x+.136,level+.022*j,z+.152],.025,0x71543c,'larch',6)
    }
  }
  for(let height of [.434,1.825,3.104]){
   for(let x of bays)pole([x+.082,height,.058],[x+.082,height,1.48],.088,birch,'schist')
   pole([-2.313,height,1.394],[2.325,height,1.394],.098,birch,'schist')
  }
  for(let a of [-1,1]){
   pole([0,1.83,1.338],[a*2.13,.439,1.338],.089,wood())
   pole([0,.439,1.249],[a*2.13,1.83,1.249],.089,wood())
  }
  for(let j=0;j<6;j++)box(.012,1.913,.219+j*.205,4.572+r(-.17,.125),.072,.195,wood())
  for(let j=0;j<5;j++)stone(-1.397+r(-.08,.08),1.984+j*.055,.856+r(-.05,.05),.61,.064,.442,slate())
  for(let z of [.596,1.217])bar(F(3.145,-.269,z),F(2.218,2.643,z),.073,.074,wood())
  for(let j=0;j<9;j++){
   const h=.107+j*.276,x=3.145-(h+.269)*.927/2.912
   pole([x,h,.556],[x,h,1.255],.063,wood())
  }
  // Reclaimed floorboards and two replacement slates leaning against scaffold.
  for(let k=0;k<3;k++)bar(F(-1.823+k*.25,-.117,1.969),F(-1.752+k*.25,1.85+r(-.067,.023),1.469),.062,.213,wood(),'larch',0,Z)
  block(-6.021,-2.04,-5.395,-1.18,scaffold)
  phase()
  F=identity
 }
 // Flooring individually cut to length, an open door and forged iron straps.
 box(0,-.056,0,7.374,.204,4.88,old,'larch',-1)
 for(let i=0;i<21;i++){
  let zz=-2.387+i*.234+.117,split=r(-2,2)
  box((split-3.612)/2,.071,zz,3.607+split,.072,.23,wood())
  box((split+3.612)/2,.071,zz,3.607-split,.072,.23,wood())
  for(const xx of [split-.035,split+.035])pole([xx,.102,zz],[xx,.112,zz],.021,coal,'iron',6)
 }
 // Hold the door flat against the left wall, with clearance for the sill.
 const doorAxis=norm([1,0,.285])
 F=frame(plus([-.811,0,2.34],doorAxis,-.724),doorAxis,Y)
 for(let j=-3;j<=3;j++)box(.207*j,1.237,0,.203,2.19,.059,wood())
 for(let side of [-1,1]){
  for(let h of [.399,2.035]){
   box(0,h,.043*side,1.459,.142,.042,old)
   box(.16,h,.072*side,1.118,.047,.021,coal,'iron')
   for(let j=0;j<6;j++)pole([.622-.181*j,h,.077*side],[.622-.181*j,h,.098*side],.024,0x8a7561,'iron',7)
  }
  bar(F(-.644,.49,.05*side),F(.637,1.945,.05*side),.047,.127,old)
  pole([-.565,1.109,.06*side],[-.565,1.109,.147*side],.061,brass,'iron')
  pole([-.565,1.109,.155*side],[-.333,1.109,.155*side],.032,brass,'iron')
 }
 F=identity
 for(let i=0;i<5;i++){
  const [px,,pz]=plus([-.811,0,2.34],doorAxis,-.29*(i+.5))
  block(px-.166,pz-.128,px+.166,pz+.122)
 }
 for(let h of [.399,2.035]){
  pole([-.811,h-.086,2.336],[-.811,h+.086,2.336],.062,coal,'iron')
  box(-.811,h,2.377,.086,.103,.098,coal,'iron')
 }
 // The original king-post ties survive even before the ceiling joists are reset.
 for(let x of [-2.508,1.672]){
  box(x,3.142,0,.183,.243,5.22,old)
  box(x,4.287,0,.177,2.319,.188,wood())
  box(x,3.267,0,.203,.271,.212,coal,'iron')
  for(let s of [-1,1]){
   bar([x,3.32,0],[x,4.373,1.511*s],.148,.169,wood())
   bar([x,2.496,2.38*s],[x,3.19,1.669*s],.143,.133,old)
   for(let z of [.081,1.759,2.166])pole([x-.107,3.15,s*z],[x+.107,3.15,s*z],.045,brass,'iron')
   box(x,3.147,2.118*s,.194,.268,.072,coal,'iron')
  }
 }
 // Iron stove over a fan of heat-darkened flagstone with inset amber firebox.
 block(-3.572,-2.383,-2.241,-1.055)
 for(let j=-1;j<=1;j++)stone(hx+j*.44,.164,-1.742,.437,.125,1.283,slate())
 for(const a of [-1,1])for(const b of [-1,1])
   bar([hx+.429*a,.221,-1.721+.301*b],[hx+.369*a,.425,-1.721+.268*b],.097,.089,coal,'iron')
 box(hx,.729,-1.721,.914,.724,.683,coal,'iron')
 for(let i of [.415,1.076])box(hx,i,-1.721,1.024,.065,.773,0x585254,'iron')
 for(let i of [.499,.542,.591])box(hx,i,-1.372,.675,.024,.057,0x1c1715,'iron')
 box(hx,.812,-1.357,.737,.394,.062,0x161715,'iron')
 box(hx,.812,-1.317,.628,.298,.026,0x9c3e18,'glow')
 for(let j=0;j<34;j++){
  const xx=hx+r(-.289,.289),h=r(.022,.223)
  pole([xx,.68,-1.303],[xx+r(-.021,.021),.68+h,-1.306],r(.017,.047),pick([0xee5d22,0xffac30,0xffd477]),'glow',5)
 }
 for(let j=-3;j<=3;j++)box(hx+j*.083,.811,-1.269,.021,.32,.024,coal,'iron')
 box(hx+.364,.799,-1.26,.051,.127,.054,brass,'iron')
 pole([hx,1.084,hz],[hx,4.647,hz],.243,coal,'iron',14)
 for(const h of [1.137,1.81,2.662,3.53,4.144])pole([hx,h,hz],[hx,h+.069,hz],.27,0x605447,'iron',14)
 function pot(x,y,z,s,c){
  for(const [a,b,d] of [[0,.086,.24],[.077,.22,.278],[.213,.254,.239],[.253,.286,.21],[.279,.307,.24]])
   pole([x,y+s*a,z],[x,y+s*b,z],d*s,c,'plain',12)
   pole([x,y+s*.304,z],[x,y+s*.311,z],.204*s,0x261912,'plain',12)
 }
 pot(hx+.175,1.105,-1.566,1.212,0x9b5a38)
 pole([hx+.175,1.478,-1.566],[hx+.175,1.501,-1.566],.289,0x99633b,'iron',18)
 pole([hx+.175,1.499,-1.566],[hx+.175,1.538,-1.566],.062,coal,'iron')
 for(let k of [-1,1]){
   pole([hx+.175+.123*k,1.351,-1.566],[hx+.175+.207*k,1.391,-1.566],.038,brass,'iron')
   pole([hx+.175+.207*k,1.391,-1.566],[hx+.175+.136*k,1.43,-1.566],.037,brass,'iron')
 }
 // Porcelain faces and a brass handrail at the stove.
 for(let k of [-1,1]){
  box(hx+k*.43,.74,-1.367,.048,.548,.052,0x917e60,'iron')
  pole([hx+k*.451,1.071,-1.34],[hx+k*.451,1.071,-1.222],.038,coal,'iron')
  for(let i=0;i<6;i++)pole([hx+k*.43,.49+.099*i,-1.355],[hx+k*.43,.49+.099*i,-1.332],.027,brass,'iron')
 }
 pole([hx-.492,1.071,-1.222],[hx+.492,1.071,-1.222],.036,brass,'iron',10)
 for(let i=0;i<5;i++){
  let xx=hx-.279+.139*i
  pole([xx,.225,-1.274],[xx,.252,-1.274],.081,0x514941,'plain',7)
 }
 for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
   const x=-2.116+i*.137+j*.067,y=.167+j*.123
   pole([x,y,-2.321],[x,y,-1.773],.134,wood())
   pole([x,y,-1.789],[x,y,-1.762],.122,pine)
 }
 block(-2.221,-2.383,-1.61,-1.702)
 function table(tx,tz,w,d,h){
   for(let a of [-1,1])for(let b of [-1,1])box(tx+a*(w*.5-.093),.052+h*.5,tz+b*(d*.5-.069),.094,h-.091,.087,wood())
   for(let a of [-1,1])box(tx,h-.129,tz+a*(d*.5-.068),w-.108,.129,.071,old)
   for(let j=0;j<4;j++)box(tx,h-.042,tz-d*.5+d*(j+.5)/4,w,.084,d*.25-.004,tint(pine,r(.68,.91)))
   for(let k of [-1,1]){
     const xx=tx+k*(w*.5-.093)
     box(xx,h*.46,tz,.068,.079,d-.087,old)
     for(let s of [-1,1]){
      const zz=tz+s*(d*.5-.069)
      box(xx,.137,zz,.111,.089,.103,old)
      pole([xx,h-.138,zz],[xx,h-.138,zz+s*.063],.029,brass,'iron')
     }
   }
   box(tx,h*.46,tz,w-.193,.073,.082,old)
 }
 table(1.512,-1.867,1.827,.803,.947)
 block(.586,-2.31,2.45,-1.39)
 table(1.314,-1.191,.656,.423,.527)
 block(.927,-1.425,1.724,-.925)
 box(1.77,.978,-1.82,.483,.061,.357,0x833f29,'plain')
 box(1.77,1.015,-1.82,.477,.057,.351,0xe2d1a9,'plain')
 box(1.77,1.046,-1.82,.487,.018,.354,0x833f29,'plain')
 box(1.77,1.058,-1.82,.381,.005,.251,0xd6c49d,'plain')
 for(let j=0;j<8;j++)box(1.774,1.062,-1.9+j*.022,.272*r(.43,1.18),.002,.005,0x54463a,'plain')
 pot(1.075,.947,-1.69,.676,0x9f6846)
 // The desk's shallow drawer and two pigeonholes carry the surveyor's tools.
 box(1.515,.834,-1.478,1.507,.131,.064,0xb5794a)
 for(let x of [1.075,1.952]){
   pole([x,.831,-1.453],[x,.831,-1.408],.063,brass,'iron')
   pole([x,.831,-1.412],[x,.831,-1.397],.048,coal,'iron')
 }
 box(.846,1.028,-2.102,.43,.159,.227,wood())
 for(let j=0;j<5;j++){
   const x=.676+j*.084
   box(x,1.112,-2.102,.061,.017,.202,0x382019)
   const tilt=r(-.045,.046)
   const h=r(1.219,1.41)
   pole([x,1.098,-2.102],[x+tilt,h,-2.097],.019,pick([coal,pine,0x536e68,0xb65935]),'larch',7)
   pole([x+tilt,h,-2.097],[x+tilt,h+.017,-2.097],.017,brass,'iron',7)
 }
 // A folded survey of the two cabins, a brass ruler and a sharpened pencil.
 box(1.458,.951,-1.91,.534,.011,.459,0xe1c994,'plain',-1)
 for(let [xx,zz] of [[1.292,-1.998],[1.442,-1.829]]){
   for(let s of [-1,1]){
    box(xx,.958,zz+.052*s,.135,.002,.004,0x613d2b,'plain')
    box(xx+.068*s,.958,zz,.004,.002,.109,0x613d2b,'plain')
   }
   box(xx+.029,.958,zz,.003,.002,.107,0x613d2b,'plain')
   box(xx,.958,zz,.133,.002,.003,0x613d2b,'plain')
 }
 box(1.401,.964,-2.097,.371,.011,.035,brass,'iron')
 for(let j=0;j<17;j++)box(1.224+.021*j,.97,-2.089,.001,.002,j%4===0?.017:.009,coal,'plain')
 pole([1.16,.955,-1.527],[1.481,.955,-1.538],.015,0x993c2f,'larch',6)
 pole([1.481,.955,-1.538],[1.493,.955,-1.538],.011,coal,'plain',5)
 // Old turned mug, with a loop handle.
 for(let i=0;i<9;i++){
   const pt=j=>[.992-.058*Math.sin(j*Math.PI/9),1.044+.056*Math.cos(j*Math.PI/9),-1.69]
   pole(pt(i),pt(i+1),.022,0x9f6846,'plain',6)
 }
 function candle(x,y,z){
  pole([x,y,z],[x,y+.036,z],.148,brass,'iron',12)
  pole([x,y+.032,z],[x,y+.218,z],.067,0xebca93,'plain')
  pole([x,y+.219,z],[x+.009,y+.259,z],.029,0xffaf41,'glow',6)
  pole([x+.009,y+.254,z],[x,y+.286,z],.014,0xfff2a2,'glow',6)
 }
 function lantern(x,y,z){
   for(let [a,b,w] of [[0,.042,.19],[.042,.066,.222],[.278,.297,.197],[.297,.322,.158],[.322,.357,.103],[.357,.366,.127]])
    pole([x,y+a,z],[x,y+b,z],w,a===.042||a===.357?brass:coal,'iron',14)
   pole([x,y+.062,z],[x,y+.282,z],.125,0xffc058,'glow',12)
   for(let s of [-1,1]){
    for(let j of [-1,1])pole([x+.063*s,y+.055,z+j*.062],[x+.061*s,y+.284,z+j*.061],.015,brass,'iron')
    pole([x+.097*s,y+.294,z],[x+.096*s,y+.39,z],.013,coal,'iron')
    pole([x+.096*s,y+.39,z],[x+.035*s,y+.448,z],.012,coal,'iron')
   }
   pole([x-.036,y+.448,z],[x+.036,y+.448,z],.016,coal,'iron')
 }
 lantern(2.193,.947,-1.871)
 // Pantry ledges flank the opening. Clay pots hold last autumn's harvest.
 for(let h of [1.277,1.906]){
   box(-1.572,h,-2.176,1.461,.073,.407,pine)
   for(let x of [-2.151,-1.018]){
    bar([x,h-.253,-2.381],[x,h-.024,-2.031],.066,.069,old)
    pole([x,h,-2.015],[x,h,-1.951],.032,coal,'iron')
   }
 }
 for(let j=0;j<4;j++){
   let x=-2.095+j*.341,s=r(.71,1.069)
   pot(x,1.313,-2.164,s,pick([0xba7445,0x76664c,0x536644,0xa9604e]))
   pole([x,1.313+s*.308,-2.164],[x,1.33+s*.308,-2.164],s*.251,pine,'larch',14)
   pole([x,1.33+s*.308,-2.164],[x,1.365+s*.308,-2.164],s*.065,wood())
   box(x,1.313+.15*s,-2.164+.137*s,.138*s,.062,.018,0xe2c087,'plain')
   for(let k=0;k<3;k++)box(x,1.313+.15*s+(k-1)*.012,-2.15+.137*s,.081*s,.005,.011,0x8e7458,'plain')
 }
 for(let j=0;j<8;j++){
   const x=-2.177+j*.085,h=r(.199,.316)
   box(x,1.942+h/2,-2.197,.078,h,.205,pick([0x994d32,0x514539,0x626447,0x3b534e]),'plain')
   for(let yy of [.047,h-.055])box(x,1.942+yy,-2.092,.071,.014,.009,0xc59f64,'plain')
 }
 for(let k=0;k<3;k++)pole([-1.231,1.943+k*.073,-2.175],[-1.231,2.016+k*.073,-2.175],.292,0xc79963,'plain',20)
 candle(-.979,1.943,-2.179)
 // Sprigs of thyme, yarrow and mountain savory, suspended from the rear wall.
 pole([.812,2.654,-2.134],[2.89,2.654,-2.134],.042,old)
 for(let x of [.867,2.808])pole([x,2.654,-2.126],[x,2.654,-2.416],.046,coal,'iron')
 for(let x of [1.057,1.436,1.864,2.33,2.667]){
  const yy=r(2.31,2.46),z=-2.143
  for(let j=0;j<7;j++){
   const xx=x+r(-.109,.109),zz=z+r(-.076,.076),y=yy+r(-.072,.052)
   const stem=pick([0x6a6a35,0x637349,0x827940,0x688050])
   pole([x,2.626,z],[xx,y,zz],.009,stem,'plain',4)
   for(let i=0;i<3;i++)bar([xx,y+.03*i,zz],[xx+r(-.05,.05),y-.051+.03*i,zz+r(-.05,.05)],.017,.043,stem,'plain',-1)
   if(rand()<.56)pole([xx,y-.032,zz],[xx,y-.062,zz],.027,pick([0xe8d1a0,0xac7334,0x89678f]),'plain',6)
  }
  pole([x,2.588,z],[x,2.674,z],.042,pine)
 }
 // Rough-sawn cot fitted to the cottage's short wall.
 phase('home',1)
 table(2.981,.656,1.054,2.189,.407)
 block(2.423,-.516,3.562,1.796,{get visible(){return present>=1}})
 for(let j of [-1,1])box(2.981,.523,.656+1.067*j,1.062,.358,.068,old)
 box(2.981,.495,.656,1.016,.19,2.063,0xd2b794,'plain')
 for(let j=-3;j<=3;j++)box(2.981,.622,-.155+j*.054,.732-.009*j*j,.159-.009*j*j,.057,0xebd5ae,'plain')
 for(let j of [-1,1])box(2.981+.266*j,.697,-.155,.021,.017,.235,0xb06c3e,'plain')
 box(2.981,.604,.933,1.059,.138,1.438,0xa85035,'plain')
 box(2.981,.679,.271,1.069,.075,.214,0xdcb781,'plain')
 for(let j=0;j<5;j++)box(2.981,.676,1.293+.052*j,1.064,.014,.018,0xf4d799,'plain')
 phase('home',2)
 for(let j=-1;j<=1;j++)box(.42,.12+j*.001,.319,2.581,.021,1.701-.072*(j+1),j===0?0xcf974e:0x753c2a,'plain',-1)
 for(let k of [-1,1])for(let j=0;j<26;j++)box(.4+1.308*k,.136,-.474+j*.063,.125,.017,.021,0xd7b077,'plain')
 for(let k of [-1,1])for(let j=-3;j<=3;j++){
  const cx=.4+.298*j
  bar([cx-.145,.135,.31],[cx,.135,.31+.537*k],.023,.011,0xdda755,'plain',-1)
  bar([cx+.145,.135,.31],[cx,.135,.31+.537*k],.023,.011,0xdda755,'plain',-1)
 }
 phase('home',3)
 for(let h of [1.57,2.11]){
   box(1.907,h,-2.205,1.95,.064,.358,pine)
   for(let z of [1.167,2.639])bar([z,h-.226,-2.369],[z,h-.022,-2.099],.071,.064,wood())
 }
 phase('home',4)
 for(let i=0;i<5;i++)pot(1.209+i*.348,1.604,-2.189,r(.54,.938),pick([0x607266,0x96563e,0x9f8547]))
 for(let j=0;j<5;j++)box(1.226+j*.072,2.302,-2.181,.066,.313,.213,pick([0x9b4633,0x584f42,0x7d7356]),'plain')
 candle(2.053,2.142,-2.161)
 phase('home',5)
 // Fireplace surround and utensils
 box(hx,1.644,-2.183,1.212,.099,.272,old)
 for(let i=0;i<3;i++){
   const xx=-2.275+i*.117
   pole([xx,.202,-1.557],[xx-.051,1.112,-1.975],.027,coal,'iron')
   pole([xx-.04,1.027,-1.939],[xx-.052,1.183,-2.011],.048,pine)
   box(xx,.253,-1.544,.081,.16,.047,coal,'iron')
 }
 phase()
 phase('home',6)
 table(-3.146,.73,.651,1.725,.638)
 phase()
 block(-3.496,-.176,-2.766,1.611,{get visible(){return present>=6}})
 // Repoussé copperware at the hearth.
 pole([-3.375,2.026,-.826],[-3.375,2.026,.674],.036,coal,'iron')
 for(let z of [-.81,.651])pole([-3.635,2.026,z],[-3.371,2.026,z],.043,coal,'iron')
 for(let j=0;j<3;j++){
  const z=-.544+.473*j,h=1.542+.069*j,w=.438-.047*j
  pole([-3.376,2.054,z],[-3.376,h,z],.041,coal,'iron')
  pole([-3.433,h,z],[-3.335,h,z],w,0xb36233,'iron',19)
  pole([-3.335,h,z],[-3.317,h,z],w*.83,0x99481e,'iron',19)
  pole([-3.317,h,z],[-3.311,h,z],w*.39,0x713722,'iron',19)
 }
 phase('home',6)
 for(let i=0;i<4;i++)pot(-3.222,.639,.149+i*.369,r(.612,1.211),0xa45831)
 phase('home',7)
 for(let i of [-1,1]){
  box(i*2.38,1.053,3.087,1.224,.197,.249,pine)
  for(let k of [-1,1])box(i*2.38+.44*k,.928,3.019,.079,.093,.421,old)
 }
 phase('home',8)
 for(let i of [-1,1])for(let j=0;j<39;j++){
   const x=i*2.38+r(-.547,.547)
   const tip=[x+r(-.09,.09),r(1.249,1.492),r(3.052,3.28)]
   pole([x,1.128,3.089],tip,.022,pick([0x6b853c,0x486b32,0x648345]),'plain',5)
   if(rand()<.59)pole(tip,plus(tip,Y,.052),.076,pick([0xe9a55f,0xffe492,0xf6e8bf,0xae4b31]),'plain',6)
 }
 phase()


 // Bake broad indirect occlusion and narrow foot contact in cabin coordinates.
 // A small common map makes room shadows a single texture fetch per pixel.
 const sw=384,sh=256,shadowPixels=new Uint8Array(sw*sh).fill(255)
 function contact(cx,cz,w,d,fade,opacity){
  const left=Math.max(0,Math.floor((cx-w-fade+4)*sw/8))
  const right=Math.min(sw,Math.ceil((cx+w+fade+4)*sw/8))
  const top=Math.max(0,Math.floor((cz-d-fade+2.8)*sh/5.6))
  const bottom=Math.min(sh,Math.ceil((cz+d+fade+2.8)*sh/5.6))
  for(let i=left;i<right;i++)for(let j=top;j<bottom;j++){
   const dx=Math.max(0,Math.abs((i+.5)*8/sw-4-cx)-w)
   const dz=Math.max(0,Math.abs((j+.5)*5.6/sh-2.8-cz)-d)
   const t=Math.min(1,Math.hypot(dx,dz)/fade)
   shadowPixels[j*sw+i]*=1-opacity*(1-t*t*(3-2*t))
  }
 }
 contact(0,-2.52,3.96,.172,.389,.68)
 contact(-1.561,2.52,.869,.172,.389,.58)
 contact(2.359,2.52,1.541,.172,.389,.61)
 for(let s of [-1,1])contact(s*3.798,0,.241,2.55,.35,.71)
 contact(-2.871,-1.737,.406,.349,.451,.74)
 contact(-1.932,-2.033,.187,.231,.214,.72)
 contact(-1.53,2.132,.726,.143,.182,.58)
 const softFeet=[[1.512,-1.867,1.827,.803],[1.314,-1.191,.656,.423],[2.981,.656,1.054,2.189],[-3.146,.73,.651,1.725]]
 for(let [cx,cz,w,d] of softFeet){
   contact(cx,cz,.39*w,.41*d,.384,.502)
   for(let a of [-1,1])for(let b of [-1,1]){
    const px=cx+a*(w*.5-.093),pz=cz+b*(d*.5-.069)
    contact(px,pz,.05,.05,.079,.76)
    contact(px,pz,.055,.055,.22,.357)
   }
 }
 const aoMap=new T.DataTexture(shadowPixels,sw,sh,T.RedFormat)
 aoMap.minFilter=aoMap.magFilter=T.LinearFilter
 aoMap.needsUpdate=true
 const snow={value:0}
 const allMats={}
 const tracks=[]
 function snowcoat(mat){
   // Local coordinates avoid snow under the eaves and on indoor objects.
   mat.onBeforeCompile=shader=>{
    shader.uniforms.casaSnow=snow
    shader.uniforms.casaOcclusion={value:aoMap}
    shader.vertexShader='varying vec3 vCasaP; varying vec3 vCasaN;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nvCasaP=position;vCasaN=normal;')
    shader.fragmentShader='varying vec3 vCasaP; varying vec3 vCasaN; uniform float casaSnow; uniform sampler2D casaOcclusion;\n'+shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
     if(vCasaP.y < .45 && abs(vCasaP.x)<3.68 && abs(vCasaP.z)<2.46){
       vec2 locCasa=vCasaP.xz/vec2(8.,5.6)+vec2(.5);
       float footOcclusion=texture2D(casaOcclusion,locCasa).r;
       diffuseColor.rgb*=mix(max(.125,footOcclusion),1.,smoothstep(.115,.448,vCasaP.y));
     }
     float revealEdge=smoothstep(.072,.411,vCasaP.y);
     diffuseColor.rgb*=mix(.51+.49*abs(vCasaN.y),1.,revealEdge);
     if(vCasaP.y>.89 && vCasaP.y<1.008 && vCasaP.z< -1.44 && vCasaP.x>.56){
       float bookDist=length(max(abs(vCasaP.xz-vec2(1.77,-1.82))-vec2(.215,.162),vec2(0.)));
       float lampDist=distance(vCasaP.xz,vec2(2.193,-1.871));
       float mugDist=distance(vCasaP.xz,vec2(1.075,-1.69));
       float deskAO=min(smoothstep(.0,.119,bookDist),smoothstep(.07,.185,min(lampDist,mugDist)));
       diffuseColor.rgb*=mix(.42,1.,max(deskAO,smoothstep(.951,1.008,vCasaP.y)));
     }
     float ridge = vCasaP.y + abs(vCasaP.z)*.687;
     float exposed = max(smoothstep(5.69,5.82,ridge),max(smoothstep(4.10,4.32,abs(vCasaP.x)),smoothstep(3.12,3.45,abs(vCasaP.z))));
     float settle = smoothstep(.18,.74,vCasaN.y)*exposed;
     float depth = smoothstep(0.,.85,casaSnow+diffuseColor.r*.26-.09);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.835,.895,.953)*(0.92+0.15*diffuseColor.r),settle*depth);
    `)
   }
   return mat
 }
 for(const [key,b] of Object.entries(all)){
  const [track,label]=key.split('/')
  const mat=allMats[label]??=(label==='glow'||label==='glass'?material(label):snowcoat(material(label)))
  const temporary=track==='scaffold'
  const mesh=b.finish(temporary?scaffold:root,mat,id+key)
  if(label==='glass')mesh.castShadow=false
  if(track&&!temporary)tracks.push([track,b.steps,mesh.geometry])
 }
 const fire=new T.PointLight(0xff7a32,1.65,4.85,1.74)
 fire.position.set(hx,.826,-1.005);root.add(fire)
 const lamp=new T.PointLight(0xffb456,1.5,4.15,1.73)
 lamp.position.set(2.191,1.237,-1.804);root.add(lamp)
 let present=0
 function update(progression={},snowAmount=0,night=0){
   present=Math.round((progression.home||0)*8)
   snow.value=Math.max(0,Math.min(1,snowAmount))
   scaffold.visible=!['beam','roof','wall','gutter','home'].every(k=>progression[k]>=1)
   for(const [name,cuts,geo] of tracks){
    const reached=Math.round(8*Math.max(0,Math.min(1,progression[name]||0)))
    geo.setDrawRange(0,cuts[reached]??geo.attributes.position.count)
   }
   allMats.glass.emissive.set(0xe99542).multiplyScalar(.041+night*1.091)
   fire.intensity=3.12+night*1.28; lamp.intensity=2.26+night*1.45
 }
 update()
 return update
}

