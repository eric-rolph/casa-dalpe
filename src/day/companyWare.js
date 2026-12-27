import * as T from 'three'

// Small coloured solids in one draw per batch. The grain runs along a board,
// a cut end and the sheltered part under a lip have their own colours. No
// external pictures, fonts, lights or modifications to the daylight shaders.
const {sin,cos,PI,hypot,min,max}=Math,TAU=2*PI
export const wood=0x9f7450,oak=0x785438,worn=0xc39a69,brass=0xc09247,iron=0x4a4240,
 linen=0xddd0ae,paper=0xf1dfb4,red=0x9f432e,green=0x617648,blue=0x3c7185,slate=0x686763
export function wares(game){
 const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:.035,side:T.DoubleSide})
 game.dress(surface)
 function batch(name,draw){
  const pos=[],rgb=[],index=[],tint=new T.Color()
  let last=-1
  function vert(x,y,z,c,k=1){
   if(c!==last){last=c;tint.setHex(c)}
   pos.push(x,y,z);rgb.push(tint.r*k,tint.g*k,tint.b*k)
   return pos.length/3-1
  }
  function face(p,q,r,u,c,k=1){
   const a=vert(...p,c,k),b=vert(...q,c,k*.965),d=vert(...r,c,k*1.025),e=vert(...u,c,k)
   index.push(a,b,d,a,d,e)
  }
  function board(x,y,z,w,h,d,c=wood,tilt=0,yaw=0){
   const u=w/2,v=h/2,b=d/2,f=min(.008,w*.14,h*.17,d*.18)
   const ct=cos(tilt),st=sin(tilt),cy=cos(yaw),sy=sin(yaw)
   const p=(a,b,l)=>{const X=ct*a-st*b;return [x+X*cy+l*sy,y+st*a+ct*b,z-X*sy+l*cy]}
   const l=[[-v+f,-b],[v-f,-b],[v,-b+f],[v,b-f],[v-f,b],[-v+f,b],[-v,b-f],[-v,-b+f]]
   // Walk the perimeter of a sawn board. Reverse the winding at the far end.
   const r=l.map(([j,k])=>p(u,j,k)),a=l.map(([j,k])=>p(-u,j,k))
   for(let i=0;i<8;i++){
    const j=(i+1)%8
    face(a[i],a[j],r[j],r[i],c,[.81,1.12,1.03,1.24,.94,.76,.57,.68][i])
   }
   for(let i=1;i<7;i++){
    index.push(vert(...a[0],c,.71),vert(...a[i+1],c,.87),vert(...a[i],c,.74),
     vert(...r[0],c,.81),vert(...r[i],c,.94),vert(...r[i+1],c,.78))
   }
   if(w<.22||h<.025)return
   const at=x*53+z*17+y*9
   for(let i=0;i<5;i++){
    const start=-u*(.56+.39*sin(at+i*14)),end=start+w*(.22+.18*cos(47*i+at))
    const e=(i%2===0),j=(.37*sin(at+i*1.74))*(e?d:h)
    const k=(A,B)=>e?p(A,v+.00045,B):p(A,B,b+.00045)
    face(k(start,j),k(start+.04,j+.002),k(end,j+.0007),k(end-.02,j-.001),c,i===2?1.28:.62)
   }
  }
  function stick(a,b,r,c=wood,n=7,end=r){
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=hypot(dx,dy,dz)
   if(len<.00001)return
   const l=hypot(dx,dz),ux=l?dz/l:1,uz=l?-dx/l:0
   const vx=dy*uz/len,vy=(dz*ux-dx*uz)/len,vz=-dy*ux/len
   const ring=(p,w,i)=>{const t=TAU*i/n,A=w*cos(t),B=w*sin(t)
    return [p[0]+ux*A+vx*B,p[1]+vy*B,p[2]+uz*A+vz*B]}
   const low=vert(...a,c,.67),high=vert(...b,c,1.12)
   for(let i=0;i<n;i++){
    const A=ring(a,r,i),B=ring(a,r,i+1),C=ring(b,end,i+1),D=ring(b,end,i)
    face(A,B,C,D,c,.98+.075*sin(i*16))
    index.push(low,vert(...B,c,.8),vert(...A,c,.7),high,vert(...D,c,1),vert(...C,c,1.05))
   }
  }
  function crock(x,y,z,line,c,n=14,sx=1,sz=1){
   let previous=-1
   for(const [r,h,k=1] of line){
    const start=pos.length/3
    for(let i=0;i<n;i++){
     const t=TAU*i/n
     vert(x+sx*r*cos(t),y+h,z+sz*r*sin(t),c,k*(.98+.04*cos(t*5)))
    }
    if(previous>=0)for(let i=0;i<n;i++){
     const j=(i+1)%n,a=previous+i,b=previous+j,d=start+i,e=start+j
     index.push(a,d,e,a,e,b)
    }
    previous=start
   }
  }
  const fruit=(x,y,z,r,c,w=1,h=1,d=1)=>crock(x,y,z,[
   [r*.04,-r*h,.52],[r*.72,-r*h*.72,.73],[r,0,.95],[r*.75,r*h*.69,1.12],[r*.025,r*h,1.23]],c,8,w,d)
  function hoop(x,y,z,wide,high,r,c,upright=true,n=12){
   const k=pos.length/3
   for(let i=0;i<n;i++)for(let j=0;j<5;j++){
    const a=i*TAU/n,b=j*TAU/5,A=cos(a)*(wide+cos(b)*r),B=sin(a)*(high+cos(b)*r),C=sin(b)*r
    if(upright==='side')vert(x-C,y+B,z+A,c,.94+.19*sin(b))
    else vert(x+A,y+(upright?B:C),z+(upright?C:B),c,.96+.16*sin(b))
   }
   for(let i=0;i<n;i++)for(let j=0;j<5;j++){
    const a=k+i*5,b=k+((i+1)%n)*5,p=(j+1)%5
    if(upright)index.push(a+j,b+j,b+p,a+j,b+p,a+p)
    else index.push(a+j,b+p,b+j,a+j,a+p,b+p)
   }
  }
  function stone(x,y,z,w,h,d,c=slate,seed=0){
   const n=7
   function at(i,high){
    const a=TAU*(i+.35)/n,k=.465+.042*sin(i*24+seed)
    return [x+cos(a)*w*k,y+h*(high?.94+.06*sin(seed+i):0),z+sin(a)*d*(.95+.08*cos(seed+i))*k]
   }
   const top=vert(x,y+h,z,c,1.16),base=vert(x,y,z,c,.5)
   for(let i=0;i<n;i++){
    const j=(i+1)%n,A=at(i,0),B=at(j,0),C=at(j,1),D=at(i,1)
    face(A,D,C,B,c,.8+.12*cos(seed+13*i))
    index.push(top,vert(...C,c,1.12),vert(...D,c,.94),base,vert(...A,c,.65),vert(...B,c,.64))
   }
  }
  // A stripe follows every fold. At a peg a garment narrows, then hangs
  // under its own weight, heavier along the old twice-turned hem.
  function cloth(x,y,z,w,h,c,coat=false,salt=0){
   const N=14,edges=[0,.07,.14,.36,.55,.79,.92,.943,.964,.99,1]
   const sample=(i,t)=>{
    const u=i/N-.5,f=(1-t),s=sin(u*26+salt+t*.77)
    return [x+w*(u*(coat?min(1,.21+6*t):1-.08*t)+t*.038*sin(salt+t*5)),
     y-h*(t+(coat?.025*sin(u*14+salt)*t:.07*cos(u*PI)*f)+.018*s*t),
     z+min(.05,.085*w)*(s+.28*cos(44*u-salt)+.43*t)]
   }
   for(let j=1;j<edges.length;j++)for(let i=0;i<N;i++){
    const a=edges[j-1],b=edges[j]
    face(sample(i,a),sample(i,b),sample(i+1,b),sample(i+1,a),
     j===7||j===9?(coat?worn:red):c,(.91+.08*cos(1.9*i+salt))*(j===10?.8:1))
   }
  }
  draw({face,board,stick,crock,fruit,hoop,stone,cloth})
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere()
  const mesh=new T.Mesh(geo,surface)
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true
  mesh.userData.solid=false
  return mesh
 }
 return {batch,dispose(){surface.dispose()}}
}

export function enamel(b,x,y,z,c,up,serial=0){
 const flip=v=>up?v:.086-v
 const body=[[.002,0,.6],[.034,0,.78],[.038,.006],[.043,.081],[.0435,.086,1.18],[.039,.086,1.2],[.038,.079,.89],[.033,.008,.6],[.002,.008,.44]]
 const line=body.map(([r,h,k])=>[r,flip(h),k])
 b.crock(x,y,z,up?line:line.reverse(),c,12)
 b.hoop(x+.045,y+.043,z,.018,.023,.004,iron,true,9)
 b.hoop(x,y+flip(.079),z,.043,.043,.0025,linen,false)
 b.hoop(x,y+flip(.012),z,.039,.039,.002,iron,false)
 for(let i=0;i<serial%3+1;i++)b.fruit(x+(i-serial%3/2)*.009,y+flip(.054),z+.041,.0035,paper)
}

export function littleLoaf(b,x,y,z,hole=false){
 const crust=0xc27f3c
 b.fruit(x,y+.043,z,.079,crust,1.55,.55,.98)
 for(let i=-1;i<=1;i++)b.stick([x+i*.044-.012,y+.079,z-.028],[x+i*.044+.012,y+.079,z+.028],.006,paper,5,.003)
 if(hole){
  b.fruit(x+.047,y+.077,z+.02,.023,0x673c22,1,.3,1)
  for(let i=0;i<6;i++)b.fruit(x+.11+i*.009,y+.004,z+.032*sin(4*i),.004,paper)
 }
}

export function provisions(b,x,y,z,key,c,hole=false){
 const {stick,crock,fruit,hoop}=b
 crock(x,y,z,[[.004,0],[.09,.002],[.118,.036],[.116,.044],[.103,.042],[.092,.019],[.003,.018]],linen,14,1.07,.79)
 hoop(x,y+.038,z,.117,.092,.0035,c,false)
 if(key==='bread')littleLoaf(b,x,y+.021,z,hole)
 else if(key==='water'||key==='coffee'||key==='tea'){
  enamel(b,x,y+.02,z,c,true)
  crock(x,y+.02,z,[[.036,.076],[.002,.076]],key==='water'?0x819a9a:key==='tea'?0xb57e37:0x492b1c,12)
 }else if(['pancake','tart','cake','jam'].includes(key)){
  const h=key==='cake'?.067:key==='pancake'?.021:.039
  crock(x,y+.019,z,[[.01,0],[.081,.004],[.088,h],[.076,h+.005],[.001,h+.005]],0xc18144)
  for(let i=0;i<9;i++){
   const a=i*2.4,k=.019*Math.sqrt(i)
   fruit(x+k*cos(a),y+.027+h,z+k*sin(a),.016,i%3?0x7a3747:0xb7513e,1,.5,1)
  }
  if(key==='tart')for(let i=-1;i<=1;i++)stick([x-.055,y+h+.041,z+i*.027-.012],[x+.057,y+h+.04,z+i*.027+.018],.004,worn)
 }else if(['risotto','gnocchi','skillet','polenta','pasta','salad'].includes(key)){
  const greens=key==='salad',tone=greens?green:key==='polenta'?0xe0ad4c:0xddbd82
  fruit(x,y+.042,z,.067,tone,1.46,.43,1)
  for(let i=0;i<17;i++){
   const a=2.4*i,k=.018*Math.sqrt(i),h=y+.072-k*.32
   fruit(x+k*cos(a),h,z+.8*k*sin(a),.014,i%5===1?red:i%4===1?green:tone,1.28,.78,.92)
  }
 }else if(key==='wood'){
  for(let i=0;i<4;i++)stick([x-.115,y+.04+(i%2)*.031,z-.02+i*.013],[x+.117,y+.044+(i%2)*.031,z-.035+i*.018],.017,wood+i*0x020305)
  hoop(x,y+.069,z,.049,.045,.004,linen,'side')
 }else if(key==='soup'||key==='cream'){
  crock(x,y+.02,z,[[.01,0],[.055,.005],[.08,.065],[.079,.069],[.07,.066],[.07,.06],[.003,.056]],key==='cream'?paper:0xb97139,13)
  stick([x+.024,y+.08,z],[x+.118,y+.11,z+.042],.006,oak)
  for(let i=0;i<5;i++)fruit(x+.042*cos(i*7),y+.079,z+.028*sin(8*i),.006,green)
 }else if(key==='thyme'){
  for(let i=0;i<6;i++){
   stick([x-.092,y+.025,z],[x+.098,y+.049+i*.004,z+.041*sin(i)],.0026,green,4)
   fruit(x+.064,y+.052+i*.004,z+.041*sin(i),.013,0x819555,2,.62,1)
  }
 }else{
  const r=key==='apple'||key==='squash'?.035:key==='berry'?.014:.019
  const tone=({apple:0xb7472c,berry:0x5b334b,squash:0xd88c2e,bean:0x9c4a37,rye:worn,porcini:oak})[key]||0x975c35
  for(let i=0;i<(r>.02?4:9);i++){
   const a=i*2.4,k=i%4?.05:0,u=x+k*cos(a),v=z+k*sin(a),h=y+.019+r+(i%4?0:.023)
   fruit(u,h,v,r,tone,1,.95,.89)
   if(key==='apple')stick([u,h+.02,v],[u+.008,h+.047,v],.002,oak,4)
  }
 }
}

// Palm-sized things on the bench. The second look often explains the first.
export function token(b,x,y,z,id,c,seen=false,year=1){
 const {stick,board,hoop,fruit,stone,crock}=b
 const line=(u,v,w,t,r=.004,k=c,h=.011)=>stick([x+u,y+h,z+v],[x+w,y+h,z+t],r,k,6)
 const slip=(k=paper)=>board(x,y+.003,z,.185,.006,.114,k)
 switch(id){
 case 'teresa':case 'key':
  hoop(x-.045,y+.01,z,.03,.021,.005,brass,false)
  line(-.015,0,.083,0,.005,brass);line(.071,0,.071,.022,.008,brass)
  line(.05,0,.05,.012,.005,brass);hoop(x-.07,y+.011,z,.042,.008,.004,red,false)
  break
 case 'aldo':case 'jaco':
  if(id==='aldo'||seen){
   slip(worn)
   for(const u of [-.04,.04]){
    line(u-.026,-.031,u,.023,.004,oak);line(u,.023,u+.026,-.031,.004,oak)
   }
   line(-.112,.062,.029,.062,.005,red)
  }else for(const u of [-.05,.045]){
   board(x+u,y+.012,z,.063,.023,.088,oak)
   for(let i=0;i<4;i++)line(u-.023+i*.015,0,u-.026+i*.018,-.074+i*.003,.0075,oak)
   line(u+.022,0,u+.044,-.026,.011,wood)
   board(x+u,y+.013,z+.044,.065,.024,.029,c)
  }
  break
 case 'viola':{
  if(!seen)slip()
  line(-.074,.034,.057,-.014,.003,green)
  for(let i=0;i<5;i++){
   const a=i*TAU/5
   fruit(x+.053+.022*cos(a),y+.016,z-.012+.021*sin(a),.014,0xa95686,1,.58,1)
  }
  fruit(x+.053,y+.021,z-.012,.011,linen)
  fruit(x-.026,y+.015,z-.01,.016,green,1,.5,2)
  break
 }
 case 'noemi':
  line(-.095,0,-.038,0,.007,iron);line(-.038,-.021,-.038,.021,.005,iron)
  for(const d of [-.021,.021])line(-.038,d,.088,d,.004,seen?brass:iron)
  break
 case 'delfina':
  hoop(x,y+.012,z,.059,.059,.009,oak,false)
  for(let i=0;i<6;i++)line(0,0,.068*cos(i*PI/3),.068*sin(i*PI/3),.005,i===1?blue:wood)
  fruit(x,y+.018,z,.016,blue)
  break
 case 'boubacar':
  slip()
  // A crown in ochre and two red diamonds. Lifting the cup exposes the king.
  line(-.044,.022,.044,.022,.006,brass)
  for(let i=0;i<3;i++)line((i-1)*.031,.022,(i-1)*.045,-.023,.007,brass)
  for(const i of [-1,1])fruit(x+i*.071,y+.011,z+i*.036,.01,red,1,.5,1)
  if(!seen)enamel(b,x,y+.006,z,c,true)
  break
 case 'nadia':
  slip(0xc6b592)
  if(seen)for(let i=0;i<13;i++)line(-.077+i*.012,-.045,-.077+i*.012,.02+.02*sin(.5*i),.003,[red,brass,blue][i%3])
  else{
   crock(x,y+.006,z,[[.037,0],[.036,.027],[.026,.032],[.023,.081],[.032,.086],[.019,.112]],brass,10)
   fruit(x,y+.061,z+.023,.018,paper,1,1.4,.55)
   hoop(x,y+.112,z,.021,.018,.003,iron,true)
  }
  break
 case 'arben':
  stone(x,y,z,.178,.042,.119,slate,seen?4:1)
  fruit(x+.025,y+.052,z+.02,.018,paper,1.2,.68,.89)
  break
 case 'zaira':
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)
   stick([x+i*.03,y,z+j*.029+(i%2)*.012],[x+i*.03,y+.018,z+j*.029+(i%2)*.012],.016,(i+j)%2?0xc4882b:0xe5b849,6)
  fruit(x,y+.029,z,.012,iron,1.3,.8,.78)
  for(const u of [-1,1])fruit(x,y+.037,z+.01*u,.008,linen,1,.45,1.5)
  break
 case 'marta':
  slip()
  for(let i=0;i<8;i++){
   const u=-.072+i*.02,w=.013*sin(i)+.012
   fruit(x+u,y+.01,z+w,.006,oak,1,.5,.82)
   if(seen)fruit(x+u,y+.01,z+w-.031,.007,slate,1,.5,.82)
  }
  break
 case 'costanzo':case 'bell':
  crock(x,y,z,[[.047,0],[.039,.023],[.031,.08],[.013,.084]],brass,9)
  hoop(x,y+.094,z,.018,.015,.004,iron)
  for(let i=0;i<min(5,year*2-1);i++)hoop(x,y+.015+i*.008,z,.044-i*.001,.044-i*.001,.0025,blue,false)
  break
 case 'lihua':
  for(let i=0;i<3;i++)stone(x+i*.019-.02,y+i*.013,z,.18-i*.025,.015,.107,[slate,0x777a72,0x555754][i],i)
  break
 case 'irma':
  for(let i=0;i<3;i++)board(x,y+.007+i*.012,z,.15,.014,.087,linen)
  line(-.046,0,.046,0,.003,red,.042);line(0,-.033,0,.033,.003,red,.042)
  break
 case 'mireille':
  slip(c)
  for(const h of [-.013,.013])for(let i=-4;i<=4;i++)line(.017*i-.005,h,.017*i+.005,h,.0018,paper)
  line(-.081,-.039,.04,.05,.0025,iron,.014)
  break
 case 'ada':
  for(const i of [-1,0,1]){
   line(-.09,i*.022,.085,i*.022,.004,iron)
   board(x-.082,y+.011,z+i*.022,.019,.015,.014,c)
  }
  break
 case 'tobia':
  slip(seen?paper:green)
  stick([x-.08,y+.021,z],[x+.082,y+.027,z],.009,worn,6,.016)
  if(year>=3)for(let i=0;i<6;i++)line(-.08+i*.026,-.044,-.065+i*.026,-.027,.002,iron)
  break
 case 'ornella':
  board(x,y+.04,z,.15,.078,.098,worn)
  line(-.082,0,.082,0,.003,linen,.081);line(0,-.054,0,.054,.003,linen,.081)
  hoop(x,y+.085,z,.034,.012,.003,red,false)
  break
 case 'beppe':
  slip(blue)
  for(const i of [-1,1])line(-.096,i*.042,.096,i*.042,.01,oak,.013)
  line(-.026,-.054,seen?.052:-.026,.055,.009,worn,.03)
  break
 }
}

export function chest(b,c){
 const {stick,board,hoop,cloth}=b
 board(0,.026,0,.59,.052,.379,oak)
 for(const i of [-1,1]){
  for(let j=0;j<3;j++){
   board(0,.088+j*.081,i*.179,.59,.076,.021,j%2?worn:wood)
   board(i*.283,.088+j*.081,0,.33,.076,.023,wood,0,PI/2)
  }
  for(const k of [-1,1]){
   board(i*.239,.162,k*.198,.046,.318,.019,oak)
   for(const j of [.035,.273])stick([i*.239,j,k*.203],[i*.239,j,k*.211],.006,iron)
  }
  hoop(i*.31,.196,0,.041,.108,.011,worn,false)
 }
 board(0,.306,0,.59,.036,.381,worn)
 for(const i of [-1,1])board(i*.188,.329,0,.022,.012,.38,iron)
 cloth(0,.343,.186,.236,.18,c)
 board(0,.34,.028,.25,.021,.325,c)
}

export function hookCoat(b,x,y,z,c){
 b.hoop(x,y+.008,z,.022,.032,.007,oak)
 b.cloth(x,y,z,.37,.82,c,true,1.7)
 for(const d of [-1,1]){
  b.cloth(x+d*.138,y-.117,z+.021,.124,.504,c,true,d*4)
  b.stick([x,y-.016,z],[x+d*.144,y-.142,z+.03],.014,oak,6,.019)
 }
 for(let i=0;i<4;i++)b.fruit(x-.024,y-.21-i*.114,z+.04,.009,brass)
}

export function corner(b,x,y,z,id,c,years){
 const {board,hoop,crock,fruit,stick}=b
 switch(id){
 case 'zaira':
  for(let i=0;i<3;i++)board(x,y+.055+i*.102,z,.31,.102,.236,i===1?linen:worn)
  board(x,y+.333,z,.342,.034,.261,slate)
  board(x,y+.039,z+.119,.151,.025,.008,iron)
  token(b,x,y+.35,z,id,c)
  break
 case 'jaco':
  for(let i=0;i<9;i++)board(x-.126+i*.031,y+.107,z,.03,.212,.151,i%2===1?iron:oak)
  for(let i=0;i<7;i++)board(x-.135,y+.023+i*.025,z+.084,.079,.019,.024,linen)
  hoop(x,y+.206,z,.06,.07,.008,wood)
  break
 case 'viola':
  for(let j=0;j<4;j++)board(x,y+.018+j*.029,z,.302,.03,.21,j===0||j===3?wood:paper)
  token(b,x,y+.124,z,id,c,true);break
 case 'delfina':
  crock(x,y,z,[[.13,0],[.151,.14],[.129,.28],[.02,.281]],wood)
  for(const h of [.034,.223])hoop(x,y+h,z,.139,.139,.009,iron,false)
  for(const d of [-1,1])fruit(x+d*.05,y+.31,z,.039,0xdba544,1.17,.83,1)
  break
 case 'noemi':
  // The first small harp frame, on her side of the trestle. No sound loop.
  stick([x-.144,y+.018,z],[x+.146,y+.399,z],.03,wood,7,.012)
  stick([x+.146,y+.4,z],[x+.144,y+.02,z],.016,oak)
  board(x,y+.023,z,.32,.045,.144,wood)
  for(let i=0;i<8;i++)stick([x-.1+.03*i,y+.045,z],[x-.1+.03*i,y+.08+.039*i,z],.0016,brass,4)
  break
 case 'nadia':
  for(let i=-1;i<=1;i++){
   crock(x+i*.106,y,z,[[.039,0],[.047,.016],[.042,.1],[.038,.107],[.005,.108]],[red,blue,brass][i+1])
   stick([x,y+.03,z+.074],[x+.063*i,y+.222,z+.093],.0047,oak)
  }
  break
 case 'arben':
  crock(x,y,z,[[.069,0],[.09,.157],[.018,.16]],0x998171)
  stick([x,y+.15,z],[x-.012,y+.432,z],.006,oak,6,.003)
  for(let i=0;i<6;i++)fruit(x+.041*(i%2?1:-1),y+.23+i*.037,z,.029,green,1.65,.54,1)
  break
 case 'boubacar':
  token(b,x-.063,y,z,'bell',c,true,years)
  token(b,x+.07,y,z,id,c,true);break
 }
}
