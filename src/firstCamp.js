import * as T from 'three'

// Keep the same wood, flax and washed duck as the finished camp. Build the
// temporary objects last so they never change the terrain or forage seeds.
export function firstCamp({standard,painted,shadow,cotton,mesh,batch,board,box,pole,solid,woods,dark,iron,brass,rope}){
 const {sin,cos,PI}=Math,turn=2*PI
 const hide=standard(0x734328,{roughness:.72,map:cotton})
 const canvas=standard(0xe3d3ae,{map:cotton,bumpMap:cotton,bumpScale:.005,side:T.DoubleSide})
 const oilcloth=standard(0x677867,{map:cotton,bumpMap:cotton,bumpScale:.006,side:T.DoubleSide})
 const felt=standard(0xab4d2d,{map:cotton,bumpMap:cotton,bumpScale:.01})
 const mark=standard(0x36271f)
 const contact=(x,y,z,w,d)=>mesh(new T.PlaneGeometry(w,d),shadow,x,y,z,-PI/2)
 const torus=(m,x,y,z,r,t)=>mesh(new T.TorusGeometry(r,t,6,32),m,x,y,z,PI/2)
 const cord=(m,pts,r=.006,steps=20)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),steps,r,6),m)
 const named=name=>{const item=batch();item.name=name;item.visible=false;return item}
 function roll(x,y,z,len,r,m){
   // A little sag between the two straps, with a tucked spiral at each end.
   const tube=new T.CylinderGeometry(r,r,len,36,34,true)
   const a=tube.attributes.position
   for(let i=0;i<a.count;i++){
     const u=a.getY(i)/len,v=Math.atan2(a.getX(i),a.getZ(i))
     const scale=1-.064*Math.exp(-((Math.abs(u)-.317)**2)*740)+.014*cos(9*v+u*6)+.011*sin(23*u+v*3)
     a.setXYZ(i,a.getX(i)*scale,a.getY(i)+.007*cos(7*v)*u,a.getZ(i)*scale)
   }
   tube.computeVertexNormals()
   mesh(tube,m,x,y+r,z,0,0,PI/2)
   for(const s of [-1,1]){
     const end=x+s*len/2,b=x+s*len*.317
     pole(m,[end-s*.01,y+r,z],[end,y+r,z],.992*r,.996*r,36)
     const pts=[]
     for(let i=0;i<50;i++){
       const t=i/49,d=r*(.066+.892*t)
       pts.push([end+s*.001,y+r+d*cos(t*20),z+d*sin(t*20)])
     }
     cord(hide,pts,.0027,68)
     mesh(new T.CylinderGeometry(r*.991,r*.991,.048,42,1,true),hide,b,y+r,z,0,0,PI/2)
     for(const dx of [-.023,.023])mesh(new T.TorusGeometry(r*.991,.0027,5,32),dark,b+dx,y+r,z,0,PI/2)
     for(const side of [-1,1]){
       box(brass,b+.026*side,y+1.509*r,z+.823*r,.006,.058,.008,.53)
       box(brass,b,y+(1.509+.15*side)*r,z+(.83-.092*side)*r,.055,.007,.007,.53)
     }
     box(hide,b,y+r*1.132,z+.972*r,.04,.101,.008,.14,0,s*.019,.003)
     for(let j=0;j<3;j++)box(mark,b,y+r*1.056+.017*j,z+.983*r,.006,.006,.006)
   }
   contact(x,y+.002,z,len*1.4,3.38*r)
 }
 function coil(x,y,z,rad,n){
   // A flat spiral with the last loose end crossing the first turn.
   const pts=[]
   for(let i=0;i<n*20;i++){
     const a=i*PI*.1,d=rad-(i/20)*.021
     pts.push([x+d*cos(a)*1.18,y+.012+.002*sin(3*a),z+d*sin(a)])
   }
   pts.push([x+.106,y+.032,z+.017],[x+rad,y+.03,z+.041],[x+rad+.091,y+.009,z+.025])
   cord(rope,pts,.0102,n*24)
   contact(x,y+.001,z,rad*3.5,rad*3)
 }
 function pegs(x,y,z){
   for(let k=0;k<6;k++){
     const u=x+.052*k,v=z+.03*sin(k*14)
     pole(woods[k%3],[u,y+.022,v],[u+.017,y+.022,v+.192],.021,.018)
     pole(dark,[u+.017,y+.022,v+.192],[u+.02,y+.022,v+.279],.018,.002,7)
     pole(iron,[u,y+.022,v-.029],[u,y+.022,v],.022)
   }
   contact(x+.14,y+.002,z+.127,.5,.48)
 }
 roll(6,.006,2.72,1.24,.18,canvas)
 roll(6,.006,2.36,1.19,.154,oilcloth)
 pegs(5.96,.004,2.976);coil(5.577,.005,3.08,.137,5)
 for(let k=0;k<3;k++){
   const z=2.09-.103*k
   pole(woods[k],[5.12,.05,z],[6.803,.05,z],.047,.047,18)
   pole(brass,[6.69,.05,z],[6.807,.05,z],.049,.049,18)
 }
 const kit=named('Packed bell tent')
 // A water-resistant groundsheet. Stitched bands follow the circular edge
 // of the deck. The loose spars are laid next to their future sockets.
 const sheet=new T.CircleGeometry(2.28,64)
 mesh(sheet,oilcloth,6,.188,1,-PI/2)
 torus(rope,6,.191,1,2.269,.01)
 for(let i=0;i<16;i++){
   const a=turn*(i+.5)/16,x=6+2.167*sin(a),z=1+2.167*cos(a)
   torus(brass,x,.192,z,.031,.006)
   if(i===1||i===14){
     pole(woods[2],[x,.15,z],[x,.237,z],.021,.026)
     box(dark,x,.239,z,.109,.031,.079,0,a,0,.007)
     torus(brass,x,.212,z,.027,.005)
   }
 }
 const floor=named('Green oilcloth and brass eyes')
 for(let k=0;k<3;k++){
   const x=5.84+k*.125,len=k===1?3.65:2.265,z=1.024+.083*k
   pole(woods[2+k],[x,.245,z-len/2],[x,.245,z+len/2],.053,.052,17)
   for(const s of [-1,1])pole(brass,[x,.245,z+s*(len/2-.102)],[x,.245,z+s*len/2],.055,.056,17)
   contact(x,.193,z,.24,len*1.35)
 }
 roll(6.965,.195,1.781,1.21,.184,canvas)
 pegs(6.432,.195,2.156);coil(6.942,.194,2.344,.173,6)
 for(let j=0;j<6;j++){
   const z=1.832+.074*j
   pole(woods[3],[4.684,.229,z],[5.537,.229,z],.03,.034)
 }
 const spread=named('Groundsheet and loose tent poles')
 // The bedding sits ready to be unrolled on the right of the doorway.
 roll(7.161,.187,1.31,.888,.15,felt)
 roll(7.161,.187,.993,.827,.147,canvas)
 box(oilcloth,7.162,.249,.574,.803,.131,.44,0,.018,0,.049)
 for(let j=0;j<4;j++)box(canvas,7.16,.313,.687+j*.018,.76,.004,.008,0,.018,0,.001)
 const bedroll=named('Bedroll on deck')
 // A stencil and a stamped, handwritten dispatch slip, on the same two
 // planked boxes that the packers have left at the bend in the track.
 const label=name=>standard(0xffedd5,{map:painted(256,q=>{
   q.fillStyle='#e7cf99';q.fillRect(0,0,256,256)
   q.strokeStyle='#795539';q.lineWidth=3;q.strokeRect(8,10,240,236)
   q.font='bold 27px Georgia';q.textAlign='center';q.fillStyle='#3d483f'
   q.fillText('VALLE MAIRA',128,49)
   q.fillRect(24,64,208,2)
   q.font='italic 26px Georgia';q.fillText('Alpe del Sole',128,107)
   q.font='bold 35px Georgia';q.fillText(name,128,182)
   q.strokeStyle='#a33921';q.lineWidth=5;q.beginPath();q.arc(202,192,35,0,turn);q.stroke()
   q.fillStyle='#a33921';q.beginPath();q.moveTo(174,203);q.lineTo(192,180);q.lineTo(201,192);q.lineTo(216,172);q.lineTo(231,203);q.fill()
 })})
 function chest(x,z,w,h,d,seed,name){
   contact(x,.015,z,w*1.6,d*1.6)
   const base=.083,top=h+base
   for(const s of [-1,1]){
     box(dark,x+s*w*.31,.042,z,.12,.083,d)
     for(let i=0;i<4;i++){
       const y=base+h*(i+.5)/4
       box(woods[(i+seed)%5],x,y,z+s*d*.5,w,h/4-.003,.036,0,0,0,.003)
       box(woods[(i+seed+2)%5],x+s*w*.5,y,z,.04,h/4-.003,d-.036,0,0,0,.004)
     }
     const end=x+s*w*.49
     for(const side of [-1,1]){
       const u=x+s*(w*.5-.059),v=z+side*(d*.5+.037)
       box(woods[1],u,base+h*.5,v,.093,h+.053,.039,0,0,0,.004)
       box(dark,x+s*(w*.5+.03),base+h*.5,z+side*(d*.5-.043),.037,h+.053,.083,0,0,0,.004)
       for(const y of [.046,h-.036]){
         pole(iron,[u,y+base,v],[u,y+base,v+side*.024],.012,.012,8)
       }
     }
     box(dark,end,top+.035,z,.086,.028,d+.11)
     const a=x+s*(w*.5+.042)
     for(const side of [-1,1])box(iron,a,top-.133,z+.129*side,.018,.069,.06)
     cord(rope,[[a,top-.133,z-.128],[a+s*.042,top-.193,z-.098],[a+s*.063,top-.213,z],[a+s*.042,top-.193,z+.098],[a,top-.133,z+.128]],.018)
   }
   for(let j=0;j<5;j++)board(woods[(j+seed)%4],x,top+.007,z+(j-2)*d*.2,w-.02,.03,d*.2-.003,j+seed,true)
   for(let k of [-1,1]){
     const u=x+k*w*.264
     box(hide,u,top+.025,z,.053,.009,d+.05)
     for(let s of [-1,1]){
       const v=z+s*(d*.5+.024)
       box(hide,u,top-h*.5,v,.053,h+.053,.012)
       box(brass,u,top-.118,v+.011*s,.07,.048,.008)
       box(hide,u,top-.118,v+.017*s,.048,.03,.005)
     }
   }
   mesh(new T.PlaneGeometry(.239,.146),label(name),x,top-.172,z+d*.5+.022,0,0,-.034)
   solid(x+offset-w*.5-.06,z-d*.5-.04,x+offset+w*.5+.06,z+d*.5+.04)
   return top+.033
 }
 const offset=-1.34
 const ty=chest(2.101,9,.921,.601,.69,1,'LARICE 01')
 const uy=chest(3.019,8.77,.677,.443,.635,4,'LOSE 02')
 // Rope-bound slate, held on two rails during the descent from the pass.
 for(let k of [-1,1])box(dark,3.018+.213*k,uy+.028,8.771,.062,.053,.496)
 const slate=standard(0x646e73,{roughness:.81,map:cotton})
 for(let k=0;k<7;k++)box(slate,3.018,uy+.078+k*.038,8.77,.559+.022*sin(k),.036,.413+.036*cos(k),0,.05*sin(3*k),0,.008)
 for(let k of [-1,1]){
   const x=3.018+.12*k
   cord(rope,[[x,uy+.053,8.55],[x,uy+.28,8.538],[x,uy+.335,8.589],[x,uy+.343,8.928],[x,uy+.304,8.998],[x,uy+.059,8.998]],.01)
 }
 roll(2.1,ty,8.98,.771,.132,oilcloth)
 for(const s of [-1,1])box(dark,2.538+s*.61,.056,8.34,.13,.11,.159)
 for(let k=0;k<5;k++)board(woods[k%4],2.52+.042*sin(k*7),.155+.085*k,8.34,1.798+.074*sin(k*18),.085,.148,k,true)
 solid(1.596+offset,8.252,3.451+offset,8.42)
 const delivery=named('Pack delivery · schist and larch')
 // After sorting the stacks, the last covered parcel waits near the table.
 const py=chest(2.876,8.884,.768,.456,.511,3,'CUCINA 03')
 roll(2.857,py,8.874,.627,.133,canvas)
 const provision=named('Final box · kitchen tools')
 return f=>{
   kit.visible=!!f&&f.clear>=3&&f.camp===0
   floor.visible=!f||f.camp>=1
   spread.visible=f?.camp===1
   bedroll.visible=f?.camp===2
   delivery.position.x=provision.position.x=offset
   delivery.visible=f?.camp>=2&&f.cargo<2
   provision.visible=f?.cargo===2
 }
}
