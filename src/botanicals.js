import * as T from 'three'

// Independent of the bed position. The same shoulders, stalk and bending
// root travel to the crate and kitchen board with the player's hand.
export const offsets={
 4:[0,.034,.01],5:[0,.035,.01],6:[0,.028,.01],
 7:[0,.141,.083],8:[0,.122,.083],9:[0,.126,.072],10:[0,.078,.087],
 11:[0,.074,.01],12:[0,.106,.01]
}
const {PI,sin,cos}=Math, tau=2*PI, smooth=T.MathUtils.smoothstep
const color=c=>new T.Color(c)
const polar=([x,y,z],a,d,h,w=0)=>[x+d*cos(a)-w*sin(a),y+h,z+d*sin(a)+w*cos(a)]
const add=(a,b)=>a.map((v,i)=>v+b[i])
const green=0x54823b,produce=0xdb4923

function surface(put,finish,points,tints,uv,indices){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 g.computeVertexNormals()
 put(g,finish)
}

// A profile is measured in mm from the centre. Join the last meridian to
// the first so a glossy fruit has no line along the back in grazing light.
function skin(put,slot,profile,n,paint){
 const points=[],tints=[],uv=[],indices=[]
 const phase=slot*2.1,scale=[1,.956,1.035][slot]
 const lo=profile[0][0],hi=profile.at(-1)[0]
 let prev
 for(const [y,r,lean=0] of profile){
  const start=points.length/3,t=(y-lo)/(hi-lo)
  for(let i=0;i<(r?n:1);i++){
   const a=tau*i/n,angle=a+phase
   const wave=sin(3*angle+3*t)*.018+cos(2*a-phase-t)*.024
   const grain=sin(51*a+19*t)*cos(43*t-5*a)
   const [c,width=1,rise=0,depth=.97]=paint(t,angle,grain,y,r)
   const d=.001*r*width*scale*(1+wave+.004*grain)
   points.push(.001*lean*cos(phase)+d*cos(a),.001*(y+rise),d*depth*sin(a)+.0004*lean*sin(phase))
   c.multiplyScalar(.99+.048*grain+.035*sin(5*a+17*t))
   tints.push(c.r,c.g,c.b)
   uv.push(i/n,t)
  }
  if(prev!=null){
   for(let i=0;i<n;i++){
    const j=(i+1)%n
    if(start===prev+1)indices.push(prev,start+i,start+j)
    else if(!r)indices.push(prev+i,start,prev+j)
    else indices.push(prev+i,start+i,prev+j,prev+j,start+i,start+j)
   }
  }
  prev=start
 }
 surface(put,produce,points,tints,uv,indices)
}

// Fold the blade about its central vein. Broad leaves develop scalloped
// margins, leek straps keep their width and curl down at the tip.
function blade({put},base,a,reach,rise,arch,width,c,scallop=0,strap=false,kind=0){
 const points=[],tints=[],uv=[],indices=[]
 const rows=kind?18:scallop?14:9,twist=.34*sin(5*a+rise*81)
 const span=kind?[-1,-.62,-.23,-.056,0,.056,.23,.62,1]:[-1,-.48,0,.48,1]
 const rib=color(kind===4?0xd44255:kind===7?0xa67f8c:0xbbcb79)
 for(let j=0;j<=rows;j++){
  const t=j/rows,curve=sin(PI*t)
  const d=reach*t*(.7+.3*t),h=t*rise+arch*curve
  let w=width*(strap?(.66+.34*curve)*(1-.88*smooth(t,.78,1)):.012+.988*curve**.68)
  if(kind===4||kind===7)w*=1.43-.86*t
  if(kind===5||kind===6){
   // A large terminal lobe and a succession of smaller lateral lobes.
   const division=kind===6?.81:.46
   const notch=.5+.5*cos(9*PI*t+.25*sin(a))
   w=width*(.017+curve**.54)*(.67+.65*t)*(1-division*notch*(1-smooth(t,.46,.67)))
  }
  for(const v of span){
   const edge=Math.abs(v),sway=sin(7*PI*t+a*.37+v*.4)
   const side=v*w*(1+scallop*edge*sway)
   const fold=.28*edge*w+side*(twist*t+.11*sway)
   const p=polar(base,a+twist*t*.55,d,h+fold+(kind&&!v?.0013*curve:0),side)
   points.push(...p)
   const dye=color(c).multiplyScalar(.88+.12*edge+.14*t+.055*sway)
   if(kind){
    const branch=Math.max(0,cos(t*10*PI-edge*3.9))**7
    const ink=edge?branch*(1-edge)*.47:1-.63*t
    dye.lerp(rib,ink*(kind===4?1:kind===7?.72:.84))
   }
   if(scallop>.2)dye.lerp(color(0xcbd18d),.23*smooth(sway,.48,1)*edge)
   tints.push(dye.r,dye.g,dye.b)
   uv.push(edge,t)
   const m=points.length/3-1
   const prev=m-span.length
   if(j&&v!==-1)indices.push(prev-1,prev,m,prev-1,m,m-1)
  }
 }
 surface(put,green,points,tints,uv,indices)
}

const roots={
 4:[[-86,0,9],[-79,9,8],[-65,21,4],[-48,42,1],[-31,58],[-12,68],[7,71],[24,68],[39,61],[52,48],[61,33],[64,18],[59,0]],
 5:[[-66,0,3],[-58,9,2],[-53,22],[-46,42],[-35,60],[-20,73],[-2,79],[13,78],[22,74],[28,70],[39,61],[48,46],[54,25],[51,0]],
 6:[[-106,0,12],[-98,9,10],[-87,19,7],[-72,27,6],[-61,31,4],[-53,34,3],[-44,36,2],[-39,37,2],[-23,40,1],[-4,43],[25,46],[47,45],[60,41],[71,32],[77,21],[78,12],[76,0]]
}
const crown={4:.06,5:.051,6:.075}
function root(k,slot,tools){
 const {put,bar}=tools,beet=k===4,turnip=k===5
 const base=color(beet?0xb62242:turnip?0x8a4198:0xf42740)
 const pink=color(beet?0xf35466:turnip?0xb764b3:0xff7769)
 const ivory=color(0xffefd3),soil=color(0x8d5736)
 skin(put,slot,roots[k],32,(t,a,g,y)=>{
  const line=sin(7*a+y*.12)+sin(4*a-1)+g
  const belt=cos(y*.48+sin(3*a)+g*.27)
  const c=base.clone().lerp(pink,.12+.09*sin(3*a)+.055*line+(beet?.36:.15)*smooth(belt,.55,1))
  if(!beet)c.lerp(ivory,1-smooth(y+line*3,turnip?5:-62,turnip?32:-38))
  c.lerp(soil,.46*(1-smooth(t,0,.33)))
  return [c,1+.009*belt]
 })
 const [y,,lean]=roots[k][0],p=[lean*.001*cos(slot*2.1),y*.001+.004,lean*.0004*sin(slot*2.1)]
 const side=slot===1?-1:1,q=add(p,[.009*side,-.029,.003])
 bar(beet?0x962138:0xe5c19b,p,q,.006,.0025,7)
 bar(beet?0x743328:0xb0825d,q,add(q,[-.005*side,-.021,.007]),.0025,.0003,5)
 for(let i=0;i<5;i++){
  const a=i*2.4+slot,p=[0,crown[k]-.005,0],node=polar(p,a,.025,.026+.009*sin(i))
  bar(beet?0xb11c39:0x90b34a,p,node,.006,.0035,6)
  blade(tools,node,a,.045+.014*cos(i),.024+.014*cos(a),.016,.018,beet?0x527541:0x7ca23b,.09,false,k)
 }
}

// The end of the short stem is also the attachment point on the plant.
export const snap={7:[.012,.135,-.023],8:[-.008,.118,-.021],9:[.008,.138,-.017],10:[-.012,.112,-.019]}
function fruit(k,slot,tools){
 const {put,bar,oval}=tools
 if(k===7){
  skin(put,slot,[[-105,0,13],[-102,23,12],[-94,41,11],[-79,56,10],[-59,66,7],[-33,69,3],[-8,65], [13,57,-3],[38,46,-4],[59,39,-3],[77,33,-1],[89,23],[95,0]],32,(t,a,g)=>{
   const bloom=smooth(cos(4*a+2*t+.18*g),.34,1)
   const c=color(0x371748).lerp(color(0x833883),.13+.52*t+.18*bloom)
   c.lerp(color(0xc785ae),.36*smooth(t+.06*g,.72,1))
   return [c]
  })
 }else if(k===8){
  skin(put,slot,[[-75,0],[-83,26],[-85,39],[-80,50],[-70,57],[-48,63],[-26,68],[-3,73],[22,77],[44,79],[61,75],[74,65],[82,51],[79,36],[68,22],[62,0]],40,(t,a,g,y,r)=>{
   const valley=(.5+.5*cos((slot===1?3:4)*a+.65*t+.32*sin(a)))**2
   const c=color(0xffc018).lerp(color(0xf17b0e),.48*valley+.23*(1-t))
   c.lerp(color(0xffeb65),.34*t+.13*g)
   return [c,1-.154*valley,-Math.sign(y)*valley*smooth(Math.abs(y),39,81)*Math.min(r/30,1)*12]
  })
 }else if(k===9){
  skin(put,slot,[[-110,0,14],[-106,19,14],[-98,32,12],[-81,43,10],[-57,48,7],[-33,47,4],[-11,44],[10,41,-2],[35,38,-4],[60,36,-4],[78,34,-2],[93,30],[101,20],[104,0]],48,(t,a,g)=>{
   const ridge=.5+.5*cos(9*a+1.28*t+.2*sin(a*3)+.19*g)
   const stripe=smooth(ridge,.54,.96)
   const c=color(0x285531).lerp(color(0x9fb844),.09+stripe*(.69+.21*g))
   c.lerp(color(0xead57a),.53*smooth(g,.72,1))
   return [c,1+.056*ridge]
  })
  oval(0x96612a,[.014*cos(slot*2.1),-.11,.005*sin(slot*2.1)],[.011,.005,.011],[],8)
 }else{
  skin(put,slot,[[-63,0],[-70,26],[-71,45],[-65,63],[-50,81],[-27,93],[-5,99],[17,98],[38,92],[55,81],[67,66],[73,50],[72,34],[64,21],[54,0]],60,(t,a,g,y,r)=>{
   const groove=(.5+.5*cos((9+slot)*a+.33*t+.4*sin(3*a)))**2
   const c=color(0xfa8220).lerp(color(0xb34010),.69*groove)
   c.lerp(color(0xffb53d),.3*t+.22*smooth(g,.7,1))
   return [c,1-.127*groove,-.115*y*groove*Math.min(1,r/22)]
  })
 }
 const y=[.093,.066,.1,.056][k-7],p=[0,y,0],joint=[.003,y+.026,-.004]
 const rind=k===10?0x887637:0x607a31
 bar(rind,p,joint,k===9?.021:.017,.011,8)
 bar(rind,joint,snap[k],.011,.008,8)
 if(k===7||k===8){
  oval(0x60822d,p,k===7?[.029,.011,.029]:[.03,.013,.03],[],12)
  for(let i=0;i<6;i++){
   const a=i*tau/6+.3*slot
   blade(tools,add(p,[0,.009,0]),a,k===7?.044:.045,k===7?-.04+.006*sin(a):.012,k===7?.003:.006,k===7?.014:.011,0x678139)
  }
 }else if(k===10){
  for(let i=0;i<6;i++)bar(rind,joint,polar(p,i*tau/6,.035,.016),.006,.002,5)
 }
}

function frond({bar,put},base,a,d,h){
 const points=[],tints=[],uv=[],indices=[]
 const end=polar(base,a,d,h)
 bar(0x87a641,base,end,.0038,.0008,5)
 for(let j=0;j<6;j++){
  const t=.24+.12*j,p=polar(base,a,d*t,h*t),size=.044*(1.23-t)
  for(const side of [-1,1]){
   const q=polar(p,a,size*.46,size*.56,side*size)
     bar(j%2?0x6a9730:0x91ad3c,p,q,.0013,.00022,4)
     // Fine thread-like divisions grow off the pinnae.
     for(let i=0;i<6;i++){
       const s=.16+i*.134, node=p.map((v,k)=>v+s*(q[k]-v))
       const b=a+side*(i%2?1.97:.16)+.21*sin(j+i), l=size*(.76-.46*s)
       const mid=polar(node,b,l*.38,l*.62),tip=polar(node,b,l*.8,l)
       const v=points.length/3, ink=color(i%2?0x62923e:0x8cb34c)
       points.push(...polar(node,b,0,0,-.0006),...polar(node,b,0,0,.0006),
         ...polar(mid,b,0,0,-.00049),...polar(mid,b,0,0,.00049),...tip)
       for(const t of [0,0,.5,.5,1]){
         const c=ink.clone().multiplyScalar(.8+.43*t)
         tints.push(c.r,c.g,c.b)
         uv.push(.5,t)
       }
       indices.push(v,v+1,v+2,v+1,v+3,v+2,v+2,v+3,v+4)
     }
  }
 }
 surface(put,green,points,tints,uv,indices)
}

function bulb(k,slot,tools){
 const {put,bar,oval}=tools
 if(k===11){
  // Broad white overlapping leaf bases taper into the fennel stalks.
  skin(put,slot,[[-72,0],[-68,34],[-57,57],[-41,74],[-15,78],[6,73],[22,63],[43,45],[60,32],[70,23],[71,0]],36,(t,a,g)=>{
   const rib=.5+.5*cos(6*a+1.26*t)
   const c=color(0xfff4ce).lerp(color(0xa4c360),.31*rib+.52*smooth(t,.38,.98))
   return [c,1-.082*rib,0,.74]
  })
  for(let j=-2;j<=2;j++){
   const p=[j*.023,.023,.017*cos(4*j+slot)],top=[j*.028,.142-.021*Math.abs(j),p[2]*1.44]
   bar(0xb2c95e,p,top,.016,.008,9)
   oval(0xd6df91,top,[.008,.002,.008],[],8)
   if(j%2===0)frond(tools,top,j*1.35+slot,.033,.054)
  }
 }else{
  skin(put,slot,[[-99,0],[-97,21],[-91,34],[-76,38],[-57,34],[-34,32],[6,31],[33,30],[51,29],[68,26],[69,0]],28,(t,a)=>{
   const seam=.5+.5*cos(5*a-.7*t)
   const c=color(0xfff2cb).lerp(color(0x76af61),smooth(t+.064*seam,.33,1))
   return [c,1-.037*seam]
  })
  for(let i=0;i<7;i++){
   const a=i*2.4+slot
   bar(0xbd9761,polar([0,-.096,0],a,.013,0),polar([0,-.096,0],a,.022,-.014-.01*cos(i)),.0019,.00045,4)
   const d=Math.abs(i-3)/3
   blade(tools,[(i-3)*.006,.042-.018*d,.012*cos(i)],(i<3?PI:0)+.27*sin(a),.016+.063*d,
    .149-.072*d+.011*cos(i),.038,.027,i%2?0x367454:0x548e62,0,true)
  }
 }
}

// Opposite leaflets grow in pairs along a bent central stalk. The whole
// crown belongs to the picked carrot. Young shoots have their own base.
function carrotSpray(slot,{put,bar},seedling){
 const points=[],tints=[],uv=[],indices=[]
 const base=seedling?[0,.002,.01]:[0,.06,0]
 const count=seedling?5:8
 for(let i=0;i<count;i++){
  const a=i*2.4+slot*.7,s=i/(count-1),reach=.092-.073*s
  const h=(seedling?.059:.024)+.047*s+.006*cos(i+slot)
  const end=polar(base,a,reach,h),mid=polar(base,a,reach*.37,h*.68)
  const stalk=t=>t<.5
   ?base.map((v,j)=>v+2*t*(mid[j]-v))
   :mid.map((v,j)=>v+(2*t-1)*(end[j]-v))
  bar(0x8ca738,base,mid,.0035,.0021,5)
  bar(0x93b442,mid,end,.0021,.0006,5)
  const c=color([0x477e31,0x669433,0x82a537,0x477e3f][(i+slot)%4])
  for(let f=0;f<11;f++){
   const t=.28+.069*f,side=f===10?0:f%2?1:-1
   const root=stalk(t),len=.034-.018*t
   for(let j=0;j<=6;j++){
    const u=j/6,w=len*(j%2?.29:.115)*sin(PI*u)**.56
    for(const v of [-1,0,1]){
     const p=polar(root,a+side*1.11,len*u*(1-.18*s),
      len*u*(.31+.46*s)+.004*sin(PI*u)+.36*w*Math.abs(v),w*v)
     const m=points.length/3
     points.push(...p)
     const dye=1+.24*u+.06*sin(4*f)
     tints.push(c.r*dye,c.g*dye,c.b*dye)
     uv.push(Math.abs(v),u)
     if(j&&v!==-1){
      if(j!==1)indices.push(m-4,m-3,m)
      if(j!==6)indices.push(m-4,m,m-1)
     }
    }
   }
  }
 }
 surface(put,green,points,tints,uv,indices)
}

export function carrotCrown(slot,tools){
 carrotSpray(slot,tools,false)
}

// The heart closes over itself while the wrapper leaves turn back at
// the lip. Bend each row up towards the margin for forked ivory veins.
function chicory(slot,{put,oval}){
 const points=[],tints=[],uv=[],indices=[]
 const ivory=color(0xffe8c4),blush=color(0xe57789)
 oval(0xe8d6ad,[0,-.071,0],[.03,.012,.03],[],12)
 const span=[-1,-.8,-.55,-.29,-.09,0,.09,.29,.55,.8,1]
 for(let layer=0;layer<3;layer++){
  const count=7-layer,radius=.09-.022*layer
  for(let i=0;i<count;i++){
   const a=slot*1.36+i*tau/count+layer*2.4
   const hue=color([0x86203f,0x9d2140,0xb82a50,0x86223e][(i+layer+slot)%4])
   for(let j=0;j<=16;j++){
    const t=j/16,curve=sin(PI*t),tip=smooth(t,.64,1)
    for(const v of span){
     const edge=Math.abs(v),wave=sin(17*t+a+v*6)
     const sweep=v*(.28+.62*curve**.51+.08*layer)
     const angle=a+sweep+.27*t+.06*wave*edge
     const s=t+(.139+.023*sin(a))*edge*curve
     const bend=s*(2.22+layer*.414+.15*cos(3*a))
     const curl=layer===0?.018*tip**3:0
     const r=.016*(1-s)+radius*sin(bend)+curl
      +.004*wave*edge+.009*v*curve+.002*cos(a)*t
     const y=-.072+(.072+.006*layer)*(1-cos(bend))
      +.009*sin(a)*tip+.006*edge*wave*t-.009*edge**2
     points.push(...polar([0,0,0],angle,r,y))
     const rib=1-smooth(edge,.012,.13-.028*t)
     const vein=j%3===1?.54*(1-.86*edge):0
     const c=hue.clone().lerp(blush,.21*layer+.18*edge+.046*wave)
     c.lerp(ivory,Math.max(rib*(1-.41*t),vein,.87*(1-smooth(t,.04,.41))))
     tints.push(c.r,c.g,c.b)
     uv.push(edge,t)
     const m=points.length/3-1,n=span.length
     if(j&&v!==-1)indices.push(m-n-1,m-1,m,m-n-1,m,m-n)
    }
   }
  }
 }
 surface(put,produce,points,tints,uv,indices)
}

export function vegetable(k,slot,tools){
 if(k===2)chicory(slot,tools)
 else if(k<=6)root(k,slot,tools)
 else if(k<=10)fruit(k,slot,tools)
 else bulb(k,slot,tools)
}

function rosette(k,slot,tools){
 const {bar}=tools,beet=k===4
 const h=offsets[k][1]+crown[k]
 bar(beet?0x9a2843:0x91ad47,[0,0,.01],[0,h,.01],.016,.011,7)
 for(let i=0;i<9;i++){
  // Front leaves splay to the sides to expose the edible shoulder.
  const a=2.28+i*.588+.14*sin(i+slot*3),s=.5+.5*sin(i*2.4+slot)
  const p=polar([0,h,.01],a,.043,.021+.046*s)
  bar(beet?0xc1304e:0x8ca442,[0,h-.008,.01],p,.005,.003,6)
  const c=beet?[0x345d37,0x597737,0x44763c]:[0x558636,0x889e3b,0x54823b]
  blade(tools,p,a,.137-.045*s,.026+.074*s,.04,.034+.009*s,c[i%3],beet?.085:k===5?.16:.08,false,k)
 }
}

// Five major veins fan out from the petiole. The younger courgette
// blades show silver sectors, deep sinuses and narrower pointed lobes.
function squashLeaf({put},p,a,L,courgette,shade){
 const points=[],tints=[],uv=[],indices=[]
 const n=40,rows=6,vein=color(courgette?0xb0bf8f:0x9cb35e)
 for(let j=0;j<=rows;j++){
   const t=j/rows
   for(let i=0;i<=n;i++){
     const b=(i-n/2)*PI/24, rib=.5+.5*cos(6*b)
     const wave=sin(i*2.6+3*a+4*t)
     const lobe=courgette?.39+.61*rib**1.4:.78+.22*rib**.68
     const reach=L*t*(.77+.23*cos(b))*(1+(lobe-1)*t**1.5+.042*t*wave)
     const fold=L*(.21*t-.29*t*t+.079*t*sin(b+a)+.07*t*(1-rib)+.025*t*wave)
     points.push(...polar(p,a+b+.073*t*sin(a),reach,fold))
     const c=color(shade).multiplyScalar(.87+.23*t+.075*wave)
     const silver=courgette&&j>1&&j<rows&&sin(i*3.91+j*1.9+a)>-.25
     c.lerp(vein,(i%8===4?.57*(1-.6*t):silver?.38:.035))
     tints.push(c.r,c.g,c.b)
     uv.push(1-rib,t)
     const v=points.length/3-1
     if(i&&j){
       indices.push(v-n-2,v-1,v)
       if(j>1)indices.push(v-n-2,v,v-n-1)
     }
   }
 }
 surface(put,green,points,tints,uv,indices)
}

// One continuous five-lobed corolla. The flowers on squash have a
// long fused throat while the nightshade flowers spread into stars.
function corolla({put,bar},p,k,slot){
 const points=[],tints=[],uv=[],indices=[]
 const gourd=k>=9, r=gourd?.043:k===7?.021:.014
 const throat=color(gourd?0xe87a07:k===7?0xffefee:0xbac86c)
 const edge=color(gourd?0xffd638:k===7?0xae78da:0xfffcda)
 const n=40
 for(let j=0;j<=5;j++){
   const t=j/5
   for(let i=0;i<n;i++){
     const b=i*tau/n,d=.5+.5*cos(b*5)
     const angle=b+.35*slot+.18*t
     const radius=r*(.09+.91*t**(gourd?1.6:1))*(1-t*t*(1-d)*(gourd?.32:.51))
     const h=r*((gourd?1.09:.24)*t+.14*d*t*t+.038*t*sin(b*10))
     points.push(...polar(p,angle,radius,h))
     const c=throat.clone().lerp(edge,t**.72).multiplyScalar(.88+.14*d+.07*cos(10*b))
     tints.push(c.r,c.g,c.b)
     uv.push(i/n,t)
     const v=j*n+i,next=j*n+(i+1)%n
     if(j)indices.push(v-n,v,next,next,next-n,v-n)
   }
 }
 surface(put,produce,points,tints,uv,indices)
 bar(0xa0ae48,add(p,[0,-.005,0]),add(p,[0,.003,0]),r*.12,r*.19,7)
 for(let i=0;i<5;i++){
   const a=tau*i/5
   bar(k===8?0x706085:0xffb415,polar(p,a,r*.09,0),
    polar(p,a,r*.064,r*(gourd?1.03:.5)),r*.069,r*.047,5)
 }
}

function squash(k,slot,tools){
 const {bar,arc}=tools, compact=k===9
 const side=slot===1?-1:1, join=add(snap[k],offsets[k])
 const runner=t=>[side*t*(compact?.029:.066),.008+t*(compact?.123:.017),-.092*t]
 // Keep the arcing peduncle attached to the existing cut point.
 arc(0x76913b,[runner(0),runner(.55),runner(1)],.011)
 arc(0x678438,[runner(.73),[side*.049,join[1]-.064,-.056],
   [side*.017,join[1]+.004,-.012],join],.008)
 for(let j=0;j<8;j++){
   const t=(j+1)/9,node=runner(t),s=.5+.5*sin(j*4+slot)
   const a=PI*1.5+(j%2?-1:1)*(.49+j*.25)+.15*cos(slot+j)
   const reach=(compact?.081:.048)+s*.019
   const p=polar(node,a,reach,.068+.067*s)
   bar(0x82a443,node,p,.006,.0038,7)
   squashLeaf(tools,p,a,(compact?.101:.115)-.017*t,compact,
     (compact?[0x356b42,0x548142,0x467b3b]:[0x507837,0x729a3c,0x5d8f36])[j%3])
 }
 const flower=[-side*.118,compact?.162:.115,.046]
 bar(0x779536,runner(.37),flower,.004,.005,6)
 corolla(tools,flower,k,slot)
 const stem=runner(.67), pts=[stem]
 for(let j=0;j<15;j++){
   const a=j*.79
   pts.push([side*(.123-.013*cos(a)),stem[1]+.034+.013*sin(a),-.037+.004*j])
 }
 arc(0x94af47,pts,.0016)
}

function vine(k,slot,tools){
 if(k>=9)return squash(k,slot,tools)
 const {bar,arc}=tools
 const join=add(snap[k],offsets[k])
 const dx=(slot-1)*.024,stem=t=>[dx*t+.011*sin(t*6),t*(join[1]+.009),-.054*t]
 arc(0x56762c,[stem(0),stem(.45),stem(.77),stem(1)],.008)
 arc(0x759438,[stem(.83),[dx,.017+join[1],-.018],join],.006)
 for(let j=0;j<10;j++){
  const t=.08+.096*j,side=j%2?1:-1
  const a=(side>0?0:PI)+side*(.32+.74*cos(j*2.3+slot*.65))
  const s=.5+.5*sin(4*j+.9*slot)
  const base=stem(t),tip=polar(base,a,.059+.029*s,.022+.03*s)
  bar(0x7d973e,base,tip,.0046,.0027,6)
  const c=k===7?[0x416036,0x586c39,0x53703d]:[0x32652e,0x61892c,0x3c7730]
  blade(tools,tip,a,.093-.012*s,.021-.043*s,.031,k===7?.04:.024,
    c[j%3],k===7?.14:.018,false,k===7?7:0)
 }
 const side=slot===1?-1:1,flower=[side*.122,join[1]-.032,.016]
 bar(0x779536,stem(.69),flower,.004,.0024,6)
 corolla(tools,flower,k,slot)
}

export function leaves(k,slot,tools){
 const {bar}=tools
 if(k===1)carrotSpray(slot,tools,true)
 else if(k===2){
  for(let j=0;j<9;j++){
   const a=j*2.4+slot,s=.5+.5*cos(j*3+slot)
   blade(tools,[0,.005,0],a,.152-.035*s,.016+.055*s,.033,.047,
    [0x707538,0x496b36,0x903749][j%3],.14)
  }
 }
 else if(k<=6)rosette(k,slot,tools)
 else if(k<=10)vine(k,slot,tools)
 else if(k===11){
  for(let j=0;j<7;j++){
   const a=j*2.4+slot,p=polar([0,0,.01],a,.055+.029*cos(a),.153+.037*sin(4*j))
   bar(0x87a742,[0,0,.01],p,.008,.004,7)
   frond(tools,p,a,.078,.079+.022*cos(a))
  }
 }else{
  for(let j=0;j<8;j++){
   const a=(j%2?PI:0)+sin(j+slot)*.67
   const base=[.009*cos(4*j),.102+.012*j,.01+.014*sin(j)]
   bar(0x90b666,[0,0,.01],base,.011,.007,6)
   blade(tools,base,a,.165-.012*j,.037+.018*j,.079,.027,j%2?0x497944:0x32765c,0,true)
  }
 }
}
