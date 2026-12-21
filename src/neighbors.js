import * as T from 'three'
const {sin,cos,PI,sqrt,exp}=Math,V=(...a)=>new T.Vector3(...a)
const mix=(c,k)=>new T.Color(c).multiplyScalar(k)
const surface=new T.MeshStandardMaterial({roughness:.93,vertexColors:true})
function build(which){
 const lady=which===0,man=which===1,girl=which===2
 let seed=221+which,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const at=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const coat=[0xd69738,0x9b4636,0x61755a][which],lining=[0xa96828,0x732e26,0x455c4b][which]
 const warm=[0x2a503e,0x3d312c,0xb94427][which],wool=[0x5d755a,0x6a3d27,0xaa4123][which]
 const hair=[0xd9cfb5,0x746052,0x834521][which],root=[0x8e7867,0x463631,0x48261d][which]
 const skin=[0xf6b183,0xd78d61,0xf5bc88][which],lip=0x813928,flax=0xffdf9b,ink=0x331f18,brass=0xc38a4a
 let positions=[],colors=[],normals=[],indices=[]
 const g=new T.Group()
 function push(shape,col,xf=null,paint){
  const base=positions.length/3
  if(xf)shape.applyMatrix4(xf)
  const vc=new T.Color(col)
  let a=shape.attributes
  for(let i=0;i<a.position.count;i++){
   let x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i),ny=a.normal.getY(i)
   positions.push(x,y,z);normals.push(a.normal.getX(i),ny,a.normal.getZ(i))
   const c=paint?paint(x,y,z,vc.clone()):vc
   let val=.94+.15*ny+.043*rand()
   colors.push(c.r*val,c.g*val,c.b*val)
  }
  for(let i of shape.index.array)indices.push(i+base)
 }
 function finish(name){
  let geo=new T.BufferGeometry()
  for(let [id,a] of [['color',colors],['position',positions],['normal',normals]])geo.setAttribute(id,new T.Float32BufferAttribute(a,3))
  geo.setIndex(indices);let m=new T.Mesh(geo,surface)
  m.name=name;m.castShadow=m.receiveShadow=true;g.add(m)
  positions=[];colors=[];normals=[];indices=[]
  return m
 }
 function egg(c,x,y,z,w,h,d,rot=0,n=12){
   const q=new T.Quaternion().setFromEuler(new T.Euler(0,0,rot))
   push(new T.SphereGeometry(1,n,Math.max(6,n*.61|0)),c,new T.Matrix4().compose(V(x,y,z),q,V(w,h,d)))
 }
 function rod(c,a,b,r,R=r,n=14){
   const delta=V(...b).sub(V(...a)),len=delta.length(),Q=new T.Quaternion().setFromUnitVectors(V(0,1,0),delta.normalize())
   push(new T.CylinderGeometry(R,r,len,n),c,new T.Matrix4().compose(V(...at(a,b,.5)),Q,V(1,1,1)))
 }
 function line(c,r,...a){
   push(new T.TubeGeometry(new T.CatmullRomCurve3(a.map(p=>V(...p))),a.length*3,r,6,false),c)
 }
 // Horizontal sections [elevation, radius X, radius Z, center Z, center X].
 function loft(c,levels,paint,n=32,fold=0){
   const geo=new T.BufferGeometry(),pos=[],ix=[]
   for(let j=0;j<levels.length;j++){
    const [y,w,d,z=0,x=0]=levels[j]
    for(let k=0;k<n;k++){
     let a=k/n*PI*2,u=1+fold*sin(a*11+y*5)
     pos.push(x+w*sin(a)*u,y,z+d*cos(a)*u)
     if(j){
       const i=j*n+k,l=j*n+(k+1)%n
       ix.push(i-n,l-n,i,l-n,l,i)
     }
    }
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals()
   push(geo,c,null,paint)
 }
 function ring(c,x,y,z,w,d,r,tilt=0){
   let m=new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(PI/2,tilt,0)),V(1,d/w,1))
   push(new T.TorusGeometry(w,r,7,32),c,m)
 }
 const leather=0x563522,jeans=man?0x344047:0x504a3f,glove=man?0x533632:lady?0x88402a:0x804937
 for(let s of [-1,1]){
  let foot=s*(man?.165:.12),z=-.41+s*.064
  // Rugged boots, felt cuffs and crossed laces
  egg(0x251b14,foot,.027,z-.054,.083,.027,.154,0,16)
  egg(leather,foot,.071,z-.058,.081,.056,.147,0,16)
  rod(leather,[foot,.069,z],[foot,.196,z+.015],.078,.068)
  ring(mix(leather,1.4),foot,.103,z+.005,.076,.073,.007)
  rod(0x877057,[foot,.177,z+.016],[foot,.212,z+.017],.073,.075)
  for(let j=0;j<3;j++){
    let y=.118+j*.019
    for(let f of [-1,1])rod(0xbd9052,[foot-.041,y,z-.049],[foot+.041,y+f*.016,z-.048],.0026)
  }
  const knee=[s*(man?.16:.103),.527,-.358]
  rod(jeans,[s*.109,.573,.024],knee,.099,.092);egg(jeans,...knee,.091,.094,.091)
  rod(jeans,[foot,.197,z+.015],knee,.068,.09)
  for(let j=0;j<3;j++)egg(jeans,...at([foot,.197,z+.015],knee,.102+j*.056),.078,.02,.072,j*.163-.2)
 }
 egg(jeans,0,.571,.009,.222,.102,.145)
 // Travel satchel folded on the bench
 const bag=0x82512c
 loft(bag,[[.475,.123,.07,.005,-.451],[.5,.146,.095,.005,-.451],[.691,.152,.081,.002,-.451],[.743,.129,.033,0,-.451],[.748,.13,.003,0,-.451]])
 egg(0x996336,-.451,.675,-.077,.155,.073,.035)
 for(let s of [-1,1]){
  let x=-.451+.079*s
  rod(leather,[x,.535,-.091],[x,.686,-.1],.014)
  egg(brass,x,.624,-.12,.01,.011,.004)
 }
 line(leather,.011,[-.586,.62,0],[-.667,.42,-.074],[-.47,.325,-.19],[-.299,.528,-.196],[-.308,.634,.012])
 const body=finish('Neighbor · boots and satchel')
 loft(coat,[[.51,.185,.147,0],[.563,.232,.178,-.023],[.695,.216,.176,-.018],[.742,.218,.185,-.021],[.775,.208,.169,-.03],[.944,.218,.148,-.057],[1.041,.236,.127,-.059],[1.101,.145,.111,-.058],[1.133,.083,.083,-.054]],(x,y,z,c)=>c.multiplyScalar(.69+.37*Math.max(0,Math.min(1,(y-.651)*3.66))),44,.024)
 for(let s of [-1,1]){
   const upper=[s*.2,1.015,-.068],elbow=[s*.272,.961,-.393],wrist=[s<0?-.04:.214,.949,-.617]
   egg(coat,...upper,.098,.089,.093)
   rod(coat,upper,elbow,.096,.079);egg(coat,...elbow,.079,.079,.079)
   rod(coat,elbow,wrist,.079,.061)
   for(const [t,sx,c] of [[.15,.089,coat],[.26,.089,coat],[.71,.068,lining],[.86,.067,lining],[.95,.066,wool]]){
    const a=at(elbow,wrist,t),b=at(elbow,wrist,t+.084)
    rod(c,a,b,sx,sx-.004)
    if(t===.86)rod(flax,a,at(elbow,wrist,t+.018),sx+.001)
   }
   for(const t of [.24,.43,.76]){
    let p=at(upper,elbow,t)
    egg(t===.24?lining:coat,...p,.096-t*.015,.096-t*.012,.043,s*.23)
   }
   const seam=at(elbow,wrist,.96)
   for(let j=0;j<12;j++){
    let k=j*Math.PI/6,d=.061
    let a=[seam[0]+cos(k)*d*.65,seam[1]+sin(k)*d,seam[2]-s*cos(k)*d*.76]
    rod(mix(wool,.72),[a[0]+s*.014,a[1],a[2]+.015],[a[0]-s*.012,a[1],a[2]-.012],.003)
   }
   // Woollen mittens curl around a tin cup, thumbs tucked above.
   let x=.09+s*.094
   egg(glove,x,.943,-.648,.039,.05,.087,0,16)
   egg(mix(glove,1.15),x-s*.02,.991,-.632,.021,.021,.047,.12,12)
   for(let j=0;j<3;j++)egg(wool,x,.942,-.684-j*.012,.035-j*.002,.044-j*.003,.004)
   line(lining,.009,[s*.119,1.102,-.16],[s*.143,1.035,-.178],[s*.068,.93,-.201],[s*.033,.854,-.207])
 }
 for(let y=.71;y<1.05;y+=.085)egg(brass,.003,y,-.208,.013,.014,.008)
 rod(skin,[0,1.05,-.064],[0,1.262,-.1],.071,.069)
 // Scarf, knitted bands and fringe
 ring(warm,0,1.08,-.076,.14,.13,.044,.104)
 ring(wool,0,1.127,-.085,.131,.125,.032,-.142)
 ring(warm,0,1.114,-.089,.139,.12,.027,.05)
 for(let s of [-1,1])ring(flax,0,1.097+s*.005,-.083,.161,.162,.0028,.04)
 if(man){
  for(let s of [-1,1]){
    const a=[s*.151,1.102,-.155],b=[s*.102,.876,-.213]
    rod(0x4a423c,a,b,.025);egg(brass,...b,.018,.017,.012)
  }
 }else{
  line(warm,.035,[-.068,1.126,-.199],[-.087,1.023,-.226],[-.074,.94,-.214],[-.096,.884,-.218])
  for(let j=0;j<9;j++)rod(wool,[-.127+j*.007,.885,-.22],[-.136+j*.007,.84+rand()*.017,-.22],.003)
 }
 const torso=finish('Neighbor · wool overcoat')
 // Mug foot is flush with the tabletop. The split rim encloses a dark brew.
 let a=.09,z=-.637
 rod(0x1f3531,[a,.883,z],[a,1.009,z],.052,.064,24);ring(flax,a,1.01,z,.064,.064,.004)
 rod(0x381a0e,[a,1.009,z],[a,1.011,z],.061,.061,22)
 line(0x203f3b,.008,[a,.983,z-.061],[a,.964,z-.105],[a,.923,z-.107],[a,.917,z-.055])
 finish('Neighbor · cup at rest')

 // A gently tapered cheek profile, using the same surface to lay in facial features.
 const cheeks=[
 [-.125,.014,.024,-.045],[-.118,.048,.057,-.034],[-.101,.071,.076,-.026],[-.087,.089,.088,-.018],
 [-.069,.103,.104,-.011],[-.047,.114,.113,-.006],[-.032,.119,.12,0],[-.017,.122,.12,.001],
 [0,.122,.118,.002],[.018,.122,.118,.002],[.044,.123,.123,.003],[.069,.122,.125,.004],
 [.094,.111,.117,.005],[.122,.087,.094,.011],[.139,.051,.065,.013],[.145,.006,.006,.012]]
 function contour(x,y){
  const i=Math.max(1,cheeks.findIndex(k=>k[0]>y))
  const a=cheeks[i-1],b=cheeks[i]
  let [_,w,d,z]=at(a,b,(y-a[0])/(b[0]-a[0]))
  return z-d*sqrt(Math.max(0,1-x*x/(w*w)))
 }
 const pt=(x,y,d=.002)=>[x,y,contour(x,y)-d]
 const rosiness=new T.Color(0xef7051),stubble=new T.Color(0x735547)
 loft(skin,cheeks,(x,y,z,c)=>{
  let f=exp(-(((Math.abs(x)-.066)/.034)**2+((y+.041)/.031)**2))
  if(z<0)c.lerp(rosiness,.66*f)
  if(man&&y<-.062)c.lerp(stubble,.2)
  if(y>.04)c.multiplyScalar(.96-(y-.04)*3.8)
  return c
 },56)
 const smile=man?-.07:-.075
 line(lip,.0026,pt(-.036,smile+.012),pt(-.023,smile+.004),pt(0,smile),pt(.023,smile+.005),pt(.036,smile+.014))
 line(0xf49a78,.0023,pt(-.015,smile-.005),pt(0,smile-.006),pt(.018,smile-.004))
 for(let s of [-1,1]){
   egg(skin,s*.12,-.026,.001,.022,.036,.02,s*.17)
   egg(0xc87558,s*.129,-.028,-.012,.009,.025,.008)
   if(!man)egg(brass,s*.129,-.057,-.01,.008,.011,.008)
   // Gently closed lids and crow's feet give a small, relaxed smile.
   const eye=(x,y,d)=>pt(x*s,y,d)
   line(ink,.0033,eye(.021,-.008),eye(.034,-.002),eye(.046,-.001),eye(.061,-.004),eye(.071,-.009))
   line(0xb86d45,.0013,eye(.024,-.016),eye(.044,-.019),eye(.06,-.014))
   if(!girl){
    line(0xb86d45,.0014,eye(.071,-.009),eye(.083,-.006),eye(.087,-.003))
    line(0xb86d45,.001,eye(.074,-.013),eye(.084,-.016))
    line(0xb86d45,.0015,eye(.03,-.049),eye(.04,-.06),eye(.042,-.069))
   }else for(let k=0;k<5;k++)egg(0xb06944,...eye(.052+rand()*.034,-.028-rand()*.016,.001),.0018,.0014,.0017)
   line(root,man?.006:.0046,eye(.021,.024),eye(.042,.032),eye(.058,.032),eye(.076,.025))
   if(girl){
    let p=new T.Matrix4().compose(V(.051*s,-.004,-.125),new T.Quaternion().setFromEuler(new T.Euler(.072,-.203*s,0)),V(1,.969,1))
    push(new T.TorusGeometry(.041,.0029,8,30),ink,p)
    line(ink,.0025,[.09*s,.003,-.119],[.109*s,.004,-.078],[.12*s,.001,-.017])
   }
 }
 if(girl)line(ink,.0025,[-.012,-.004,-.125],[0,.001,-.13],[.012,-.004,-.125])
 egg(skin,0,-.015,-.116,.014,.03,.016)
 egg(man?0xc77950:0xea9874,0,-.033,-.128,man?.025:.019,man?.018:.015,man?.024:.019,0,18)
 for(let s of [-1,1])egg(lip,s*.01,-.044,-.135,.004,.002,.004)
 // Hair groups are irregular locks, with fine sunlit strands combed over the curve.
 egg(root,0,.019,.05,.134,.149,.116,0,24)
 function lock(c,r,a,b,d,k=0){
   line(c,r,a,b,d)
   egg(c,...a,r,r,r);egg(c,...d,r*.91,r*.92,r*.91)
   if(k>0)for(let j=0;j<k;j++){
     let offs=([x,y,z])=>[x+(j-(k-1)*.5)*.006,y+.001,z-r*.981]
     line(mix(c,j%2?.77:1.34),.0014,offs(a),offs(b),offs(d))
   }
 }
 if(man){
  // Fitted beard under the chin, with silver temples and a parted moustache.
  for(let j=-11;j<=11;j++){
    let f=j/11,x=f*.106
    let start=-.089+Math.abs(f)**3*.063
    let a=pt(x,start,-.001),b=[x*.89,start-.03,a[2]-.003],d=[x*.74,-.143+.047*f*f+rand()*.008,-.088+.041*f*f]
    lock(mix(hair,.64+rand()*.68),.012,a,b,d,1)
  }
  for(let s of [-1,1]){
    lock(hair,.012,[.006*s,-.05,-.118],[.028*s,-.052,-.121],[.052*s,-.063,-.1],2)
    lock(root,.022,[.112*s,.067,-.017],[.116*s,.027,-.036],[.111*s,-.014,-.021])
  }
  const red=0xb63e25
  loft(red,[[.047,.125,.135,0],[.085,.142,.137,.003],[.129,.131,.13,.007],[.163,.095,.099,.025],[.177,.051,.06,.037],[.181,.001,.001,.041]],null,64,.021)
  ring(red,0,.068,0,.129,.129,.026,.043)
  for(let j=0;j<42;j++){
   let a=2*PI*j/42,s=sin(a),c=cos(a)
   const h=mix(red,.72+rand()*.33)
   line(h,.003,[s*.141,.046,c*.141],[s*.154,.069,c*.154],[s*.147,.087,c*.147])
   line(mix(red,.83),.002,[s*.141,.089,c*.141],[s*.125,.138,c*.125+.015],[s*.049,.175,c*.061+.031])
  }
 }else if(lady){
  egg(warm,0,.097,.049,.151,.091,.15,0,28)
  ring(wool,0,.117,.008,.122,.116,.015,.107)
  for(let s of [-1,1]){
    lock(warm,.037,[s*.11,.114,.026],[s*.141,.03,.041],[s*.124,-.069,.053])
    for(let j=0;j<12;j++){
     let a=(j+.26)*.13,u=sin(a),v=cos(a),x=s*u*.116,y=.069-.052*u**4+rand()*.008,z=-v*.097
     egg(mix(hair,.73+.31*rand()),x,y,z,.024,.026,.023)
     egg(hair,x+.005*s,y+.006,z-.008,.019,.018,.021)
    }
    lock(hair,.013,[s*.105,.046,-.048],[s*.12,.004,-.041],[s*.112,-.028,-.033],1)
    lock(warm,.025,[0,-.034,.15],[s*.045,-.091,.147],[s*.081,-.121,.137])
  }
  for(let j=0;j<6;j++){
    let a=PI*j/3;egg(0xe7a23a,-.115+cos(a)*.021,.114+sin(a)*.019,-.068,.012,.014,.008,a)
  }egg(0x7c4020,-.115,.114,-.076,.013,.013,.009)
 }else{
  egg(root,0,.102,.014,.115,.069,.12,0,24)
  for(let s of [-1,1]){
   for(let j=0;j<5;j++){
    let h=.018*j
    lock(mix(hair,.56+rand()*.56),.029,[.017,.092+h*.49,-.081+h],[s*.099,.073+h*.62,-.075+h],[s*.121,.006+h*.25,.016+h],3)
   }
   lock(mix(hair,.84),.017,[.021,.124,-.077],[s*.044,.092,-.105],[s*.089,.061,-.077],2)
   line(mix(hair,.8),.005,[s*.106,.067,-.074],[s*.117,-.014,-.063],[s*.125,-.061,-.061],[s*.118,-.085,-.075])
   lock(root,.037,[.116*s,.055,.031],[.104*s,-.024,.086],[.058*s,-.107,.07])
  }
  for(let j=0;j<9;j++){
    let x=-.069+sin(j*PI*.5)*.012
    egg(mix(hair,.4+.6*rand()),x,-.105-j*.032,.096+j*.003,.034-j*.001,.043,.036,(-1)**j*.56)
  }
  rod(warm,[-.07,-.39,.12],[-.068,-.36,.12],.025)
  egg(hair,-.064,-.415,.12,.031,.042,.028)
 }
 const head=finish('Neighbor · '+['Teresa','Aldo','Viola'][which])
 head.position.set(0,man?1.304:1.276,-.122)
 g.position.set(5.55,0,6.927)
 return {g,head,torso,body}
}
export function guests(scene){
 const people=[]
 let prev=-1
 return (index,t)=>{
   if(index!==prev){
    if(people[prev])people[prev].g.visible=false
    if(index>=0){
      if(!people[index]){people[index]=build(index);scene.add(people[index].g)}
      people[index].g.visible=true
    }
    prev=index
   }
   const p=people[index];if(!p)return null
   let phase=t*1.53+index,breath=sin(phase),nod=exp(-((((t%13)-3)*4)**2))
   p.head.position.y=(index===1?1.304:1.276)+breath*.0033
   p.head.rotation.set(-.064+.026*breath-.117*nod,.18+.142*sin(.47*t),.043*sin(.612*t+index))
   p.torso.position.y=.0014*breath
   return p.g.visible?index:null
 }
}

