import * as T from 'three'

// All measurements are metres. Rigid sections turn at the seam, with a
// little overlap at the rolled hems. One skeleton per person, two draws
// so the working hand can stay in the first-person picture by itself.
const {cos,sin,PI}=Math
const tau=PI*2
const black=0x2b2522,sole=0x39312a,leather=0x6c4936,edge=0x9c6846,iron=0x584b3d,
 linen=0xc4b99c,stitch=0xbd9b69,copper=0xc58a52,knit=0x52483c,denim=0x424c50

// A slub in the weft every few threads, alternating twill on the cuff.
// The bottom corner of the same tile is smooth for eyes and bare skin.
function twill(){
 const size=64,bytes=new Uint8Array(size*size*4)
 let s=921
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  s=(Math.imul(1664525,s)+1013904223)>>>0
  const n=(j*size+i)*4,rib=(i+j*2)&7,slub=j%16===7?8:0
  const v=i<6&&j<6?245:204+(rib<3?21:rib<6?11:0)+slub+(s>>>28)
  bytes[n]=v;bytes[n+1]=v;bytes[n+2]=v;bytes[n+3]=255
 }
 const tex=new T.DataTexture(bytes,size,size)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=tex.needsUpdate=true
 return tex
}
function cut(){
 const xyz=[],uv=[],rgb=[],idx=[],which=[],weight=[],color=new T.Color()
 const mat=new T.Matrix4(),up=new T.Vector3(0,1,0),v=new T.Vector3(),p=new T.Vector3(),rot=new T.Quaternion()
 let joint=0
 const use=i=>{joint=i}
 function vertex(x,y,z,shade,u,v,turn){
  if(turn){p.set(x,y,z).applyMatrix4(turn);xyz.push(p.x,p.y,p.z)}
  else xyz.push(x,y,z)
  rgb.push(color.r*shade,color.g*shade,color.b*shade);uv.push(u,v)
  which.push(joint,0,0,0);weight.push(1,0,0,0)
 }
 // Layers are [height, half width, half depth, centre x, centre z, value].
 function loft(col,rows,n=12,cloth=false,turn=null){
  color.setHex(col)
  let distance=0
  const width=Math.max(1,Math.round(rows[rows.length>>1][1]*tau/.17))
  for(let j=0;j<rows.length;j++){
   const [y,w,d,x=0,z=0,l=1]=rows[j],start=xyz.length/3
   if(j)distance+=y-rows[j-1][0]
   for(let i=0;i<n;i++){
    const a=tau*i/n,t=cloth?1+.017*cos(3*a+y*32)+.009*sin(7*a+y*17):1
    const tone=l*(cloth?.95+.048*sin(a*3+y*8):1)
    vertex(x+w*cos(a)*t,y,z+d*sin(a)*t,tone,cloth?width*i/n:.04,cloth?distance/.17:.04,turn)
    if(j){
     const b=start+i,c=start+(i+1)%n
     idx.push(b-n,b,c-n,c-n,b,c)
    }
   }
   if(!j||j===rows.length-1){
    for(let i=1;i<n-1;i++)idx.push(start,start+(j?i+1:i),start+(j?i:i+1))
   }
  }
 }
 function oval(c,x,y,z,w,h,d,n=9){
  loft(c,[[-.98,.18,.77],[-.67,.76,.92],[0,1,1],[.67,.76,1.03],[.98,.18,1]]
   .map(([u,k,s])=>[y+u*h,w*k,d*k,x,z,s]),n)
 }
 function seam(c,a,b,r,q=r,n=6){
  v.fromArray(b).sub(p.fromArray(a))
  const h=v.length()
  mat.makeRotationFromQuaternion(rot.setFromUnitVectors(up,v.normalize())).setPosition(p)
  loft(c,[[-.1*r,r,r],[h+.1*q,q,q]],n,false,mat)
 }
 function geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(which,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
  g.setIndex(idx);g.computeVertexNormals()
  return g
 }
 return {use,loft,oval,seam,geometry}
}

function portrait(k,host,wool,hem){
 const {loft,oval,seam}=k
 const skin=host?0xb77858:0xcf926b,rose=host?0x995c46:0xb77252,hair=host?0x402d25:0x533c2e
 // Local origin between the ears. Low, broad planes at the jaw,
 // off-centre parting, recessed eyes and a brim above both of them.
 loft(skin,[[-.134,.035,.048,0,-.031,.67],[-.115,.057,.064,0,-.019,.83],
  [-.076,.075,.078,0,-.011,.95],[-.035,.082,.091,0,-.002,1.04],
  [-.008,.081,.087],[.018,.083,.093],[.059,.085,.097,0,.006,.89],[.112,.058,.06]],18)
 oval(hair,0,.006,.048,.089,.106,.065,13)
 for(const s of [-1,1]){
  const x=s*.033
  oval(rose,.084*s,-.026,.003,.012,.029,.019)
  oval(skin,.085*s,-.02,-.007,.013,.022,.012)
  oval(hair,.073*s,.003,-.025,.014,.055,.034)
  oval(rose,x,-.007,-.082,.021,.01,.007)
  oval(0xdac4aa,x,-.007,-.085,.015,.0054,.005)
  oval(0x473829,x,-.006,-.089,.005,.005,.0025)
  oval(black,x,-.006,-.091,.0027,.0034,.001)
  oval(0xe8d6b5,x-.0016,-.0046,-.092,.001,.001,.0007,6)
  seam(hair,[.013*s,.009,-.093],[.041*s,.015,-.083],.0038,.0042)
  seam(hair,[.041*s,.015,-.083],[.059*s,.008,-.068],.0042,.0018)
  seam(rose,[s*.019,-.076,-.089],[0,-.079,-.092],.002,.003)
  for(let i=0;i<3;i++)seam(hair,[s*(.067+i*.004),.029,-.05+i*.015],
   [s*(.074+i*.002),-.03-i*.007,-.019+i*.013],.009,.003)
 }
 loft(skin,[[-.059,.012,.009,0,-.093,.74],[-.05,.015,.015,0,-.098],
  [-.038,.011,.017,0,-.095],[-.012,.008,.01,0,-.089],[.009,.008,.006,0,-.087]],9)
 oval(rose,0,-.083,-.089,.015,.003,.004)
 if(host){
  loft(hair,[[-.139,.032,.041,0,-.035],[-.124,.052,.067,0,-.021],[-.102,.068,.078,0,-.013],
   [-.091,.071,.08,0,-.009]],16)
  for(const s of [-1,1])seam(hair,[.001*s,-.066,-.096],[s*.026,-.072,-.087],.005,.003)
 }else{
  oval(hair,-.025,-.067,.094,.065,.055,.057,13)
  for(let i=0;i<5;i++)seam(0x654636,[.063-i*.024,.037,.083],[.013-i*.021,-.08,.107],.008,.007)
 }
 loft(wool,[[.016,.087,.103],[.047,.098,.114],[.091,.09,.102,.006,.012],
  [.119,.068,.082,.013,.022],[.136,.024,.04,.022,.036]],18,true)
 loft(hem,[[.018,.091,.106,0,0,.71],[.024,.098,.113],[.057,.1,.115],[.065,.094,.11]],22,true)
 for(let i=0;i<30;i++){
  const a=i*tau/30
  seam(wool,[cos(a)*.098,.026,sin(a)*.113],[cos(a+.014)*.1,.058,sin(a+.014)*.115],.0016)
 }
 seam(stitch,[-.032,.049,-.108],[-.011,.05,-.117],.0024)
}

function jacket(k,host,wool,hem){
 const {loft,oval,seam}=k
 // Yoke, gusset and deep cuffs. Cord in the hem, a repaired elbow,
 // a flat pocket, dull brass studs and an old leather shoulder strap.
 loft(wool,[[-.052,.162,.119,0,.014,.7],[-.022,.19,.129,0,.008],[.014,.194,.13],
  [.049,.188,.124],[.079,.193,.129,0,.006,.82],[.107,.183,.121],[.17,.169,.11],
  [.284,.181,.12],[.371,.201,.128],[.427,.213,.115],[.466,.164,.092],[.484,.08,.075]],18,true)
 loft(hem,[[-.031,.193,.134],[.008,.195,.134]],18,true)
 loft(hem,[[.369,.204,.13],[.381,.212,.131],[.444,.209,.111],[.463,.181,.101],[.487,.086,.078]],18,true)
 loft(host?0xb37652:0xc78965,[[.438,.062,.075],[.537,.061,.064],
  [.605,.059,.054,0,.009],[.658,.048,.05,0,.012],[.687,.036,.038,0,.004]],14)
 loft(knit,[[.434,.095,.109],[.467,.119,.116],[.509,.1,.104],[.533,.086,.089]],15,true)
 seam(hem,[0,.008,-.128],[0,.17,-.112],.011)
 seam(hem,[0,.17,-.112],[0,.429,-.122],.011)
 for(let i=0;i<6;i++)oval(iron,.001,.039+i*.071,-.137+(i===0?0:i<4?.011:.004),.006,.006,.004,7)
 for(const side of [-1,1]){
  const a=[side*.047,.055,-.131],b=[side*.148,.117,-.078]
  seam(hem,a,b,.011);seam(stitch,[a[0],a[1]+.005,a[2]-.01],[b[0],b[1]+.005,b[2]-.009],.0014)
 }
 seam(leather,[.133,.454,.069],[-.088,.106,.126],.021,.016,8)
 seam(leather,[.13,.458,-.079],[.02,.292,-.131],.02,.018,8)
 seam(leather,[.02,.292,-.131],[-.126,.093,-.104],.018,.021,8)
 oval(copper,.055,.349,-.137,.013,.017,.005)
 loft(leather,[[.033,.078,.044,-.167,-.071],[.046,.083,.052,-.167,-.074],
  [.14,.084,.048,-.167,-.073],[.161,.071,.044,-.16,-.078]],10)
 seam(edge,[-.237,.12,-.113],[-.1,.125,-.128],.007)
 oval(copper,-.164,.109,-.128,.006,.006,.003)
}

function limb(k,s,wool,hem){
 const {loft,seam,oval}=k
 // Sleeve along local +Y from shoulder to wrist.
 k.use('upper'+s)
 loft(wool,[[-.067,.035,.039],[-.044,.075,.078],[.014,.088,.092],[.08,.078,.081],
  [.19,.066,.069],[.248,.067,.066],[.273,.061,.063],[.304,.065,.059],[.346,.046,.041]],12,true)
 k.use('lower'+s)
 loft(wool,[[-.041,.045,.049],[.013,.068,.064],[.06,.074,.066],[.129,.061,.057],
  [.19,.054,.057],[.203,.053,.05],[.22,.058,.057],[.257,.045,.04]],12,true)
 oval(hem,s*.05,.05,.022,.024,.069,.048)
 for(let i=0;i<5;i++)seam(stitch,[s*.07,.025+.009*i,.008],[s*.071,.029+.009*i,.021],.0013)
 loft(hem,[[.211,.055,.056],[.228,.062,.058],[.257,.055,.054],[.269,.048,.045]],13,true)
 loft(knit,[[.258,.046,.044],[.294,.04,.039]],12,true)
 for(let i=0;i<11;i++){
  const a=tau*i/11
  seam(0x665b4d,[.046*cos(a),.268,.043*sin(a)],[.04*cos(a),.292,.039*sin(a)],.002)
 }
 k.use('palm'+s)
 loft(edge,[[-.015,.032,.022],[.014,.037,.026],[.044,.047,.026],[.074,.046,.018],[.094,.039,.015]],12)
 loft(leather,[[-.01,.038,.032],[.013,.04,.032],[.028,.038,.028]],12)
 for(let i=0;i<3;i++)seam(stitch,[-.009+i*.01,.03,.026],[-.019+i*.018,.077,.017],.0013)
 for(let i=0;i<5;i++){
  const n=i===4?2:3
  for(let j=0;j<n;j++){
   k.use('finger'+s+'.'+i+'.'+j)
   const a=lengths[i][j],r=(i===4?.014:i===3?.009:.0106)-j*.0007
   const tip=j===n-1
   loft(edge,[[-.006,r*.85,r*.88],[.002,r*1.02,r],[a*.68,r*.94,r*.95],[a,r*(tip?.6:.96),r*(tip?.54:.95)]],8)
   seam(leather,[-s*r*.96,0,0],[-s*r*.9,a*.8,0],.0011)
   if(tip)oval(leather,0,a*.54,-r*.8,r*.67,a*.37,r*.29,7)
  }
 }
}
export const lengths=[[.041,.025,.022],[.045,.028,.024],[.041,.027,.022],[.033,.021,.019],[.04,.034]]
function legs(k,s){
 const {loft,seam,oval}=k
 k.use('calf'+s)
 loft(denim,[[-.01,.06,.056],[.053,.067,.066],[.077,.062,.062],[.132,.068,.073],
  [.233,.08,.08],[.338,.074,.075],[.396,.073,.08],[.442,.056,.055]],12,true)
 k.use('thigh'+s)
 loft(denim,[[-.056,.04,.047],[-.027,.074,.078],[.05,.081,.089],[.137,.089,.09],
  [.244,.099,.105],[.348,.1,.109],[.44,.088,.096],[.468,.064,.087]],13,true)
 seam(0x586163,[s*.082,.058,.003],[s*.098,.32,.003],.0027)
 k.use('boot'+s)
 loft(sole,[[.004,.056,.13,0,-.046],[.016,.068,.145,0,-.046],[.034,.069,.145,0,-.046]],14)
 loft(edge,[[.031,.067,.143,0,-.046],[.042,.068,.143,0,-.046]],14)
 loft(leather,[[.042,.066,.141,0,-.046],[.071,.066,.136,0,-.046],[.088,.063,.119,0,-.035],
  [.117,.06,.088,0,-.011],[.153,.065,.072,0,.004],[.196,.065,.066,0,.004]],14)
 loft(sole,[[.169,.067,.068],[.201,.067,.069],[.212,.064,.064]],12)
 for(let i=0;i<4;i++){
  const y=.1+.017*i,z=-.146+.021*i
  seam(stitch,[-.029,y,z+.013],[.029,y+.016,z+.028],.0024)
  seam(stitch,[.029,y,z+.013],[-.029,y+.016,z+.028],.0024)
  for(const side of [-1,1])oval(iron,.028*side,y,z+.017,.0045,.004,.003,6)
 }
}

// Rigid bones are siblings. Coordinate frames come directly from the
// solved elbow, wrist, knee and ankle, with no matrix inversions per limb.
export function cloth(game){
 const map=twill(),mat=new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:map,bumpScale:.0024,roughness:.86})
 mat.name='td.twill';game.dress?.(mat)
 function person(host){
  const key=host?'td.host':'td.friend',wool=host?0x5f6b56:0x4a6370,hem=host?0x434e3c:0x344b55
  const root=new T.Group(),bones=[],bone={},pieces=[]
  root.name=key;root.userData.solid=false;root.userData.soft=true
  const batch=f=>{
   const k=cut(),use=k.use
   k.use=id=>{
    const b=new T.Bone()
    b.name=key+'.joint.'+id;bone[id]=b;root.add(b)
    use(bones.push(b)-1)
   }
   f(k);pieces.push(k.geometry())
  }
  batch(k=>{
   k.use('coat');jacket(k,host,wool,hem)
   k.use('head');portrait(k,host,wool,hem)
   k.use('wrap')
   const yarn=host?0x875038:0xa75839
   k.loft(yarn,[[.424,.108,.124],[.448,.126,.134],[.467,.121,.145],[.488,.129,.139],[.526,.117,.121]],18,true)
   k.seam(yarn,[-.072,.481,-.116],[-.111,.311,-.119],.035,.026,9)
   for(let i=-3;i<=3;i++)k.seam(i%2?yarn:linen,[-.111+i*.006,.307,-.12],[-.119+i*.007,.282+(i%2)*.005,-.117],.002)
   legs(k,-1);legs(k,1);limb(k,-1,wool,hem)
  })
  batch(k=>limb(k,1,wool,hem))
  const skin=new T.Skeleton(bones)
  let triangles=0
  const [body,arm]=pieces.map((g,i)=>{
   const mesh=new T.SkinnedMesh(g,mat)
   triangles+=g.index.count/3
   mesh.name=key+(i?'.hand':'.coat')
   mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.94,0),1.59)
   mesh.userData.solid=false;mesh.receiveShadow=true
   mesh.bind(skin,new T.Matrix4());root.add(mesh)
   return mesh
  })
  game.scene.add(root);game.name?.(key,root)
  return {root,bone,body,arm,triangles,dispose(){
   game.name?.(key,null);root.removeFromParent()
   for(const g of pieces)g.dispose()
   skin.dispose();root.clear()
  }}
 }
 return {person,dispose(){map.dispose();mat.dispose()}}
}
