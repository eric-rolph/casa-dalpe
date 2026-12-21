import {radial,lerp} from './flora.js'

const {PI,sin,cos}=Math, tau=2*PI, turn=2.399963
// Height, blade reach and half-width, mature and new leaves, stem, margin.
const paired={
 'Mountain thyme':[.122,.012,.0038,0x466f51,0x779859,0x896053,'oval'],
 'Winter savory':[.235,.026,.0026,0x345b31,0x799644,0x926b49,'oval'],
 'Nettles':[.406,.069,.026,0x2d622d,0x669337,0x7a7645,'nettle'],
 'Lemon balm':[.282,.052,.023,0x578536,0x98bc4b,0x859b46,'lemon'],
 'Meadow sage':[.392,.052,.018,0x436537,0x73934e,0x737f47,'mint'],
 'Peppermint':[.293,.059,.016,0x296341,0x5b9351,0x743e58,'mint'],
 'Oregano':[.248,.033,.013,0x4d753b,0x84a14e,0x8e4c4c,'oval'],
 'Marjoram':[.196,.023,.009,0x73855a,0xa5b579,0x808455,'oval']
}

export function sprig(name,slot,base,a,stand,crop,rand,nectar){
 const size=.9+.21*rand()
 const root=radial(base,a,0,-.016),cut=radial(base,a,.002,.019)
 const green=0x7f9840,light=0xb3be62
 stand.rod(root,cut,.005,0x747740,.0033)
 stand.bulb(lerp(root,cut,.72),.006,.011,green,7,4)
 crop.bulb(cut,.0036,.003,green,6,3)

 // Every stalk starts in the same crown. The outer leaves can survive a cut.
 function stalk(angle,reach,rise,r,color){
   const tip=radial(cut,angle,reach,rise*size)
   const elbow=radial(lerp(cut,tip,.54),angle,-reach*.21,0,.004)
   crop.rod(cut,elbow,r,color,r*.9)
   crop.rod(elbow,tip,r*.9,color,r*.71)
   return tip
 }
 function rosette(n,L,w,rise,shape,dark,pale,petiole=.009){
   for(let j=0;j<n;j++){
     const t=j/(n-1), u=a+turn*j, place=j<2?stand:crop
     const from=j<2?lerp(root,cut,.86):cut
     const knee=radial(from,u,petiole*(1-.45*t),.008+rise*t*.24)
     place.rod(from,knee,.0017,green,.0012)
     place.leaf(knee,u,L*(1.02-.36*t)*(.92+.14*rand()),w*(1-.23*t),
       .009+rise*t,j>n-3?pale:dark,shape,.21+.1*rand())
   }
 }
 if(name==='Dandelion'){
   rosette(10,.081,.016,.081,'dandelion',0x57802d,0x88ad38)
   const p=stalk(a,.032,.154,.0026,0x929f46)
   crop.bulb(radial(p,a,0,-.004),.007,.008,0x678432,8,4)
   for(let j=0;j<10;j++)crop.leaf(p,a+j*tau/10,.011,.0011,-.009,green,'needle')
   // Tight upright rays in the middle, flattened straps toward the rim.
   for(let ring=0;ring<3;ring++){
     const n=41-ring*9, len=.024-ring*.005
     for(let j=0;j<n;j++){
       const u=a+j*tau/n+ring
       crop.leaf(radial(p,u,.002,0),u,len,len*.102,.003+ring*.005+rand()*.003,
         [0xffdf2e,0xffc913,0xfda808][ring],'petal',-.12)
     }
   }
   crop.bulb(radial(p,a,0,.006),.008,.007,0xf5a417,9,5)
   nectar.push(p)
   return
 }
 if(name==='Primrose'||name==='Violets'){
   const violet=name==='Violets'
   if(violet)rosette(8,.041,.023,.054,'heart',0x326436,0x59854b,.029)
   else rosette(9,.077,.022,.043,'primrose',0x4e7c33,0x8baa49)
   for(let j=0;j<3;j++){
     const u=a+turn*j, p=stalk(u,.017+j*.011,.087+rand()*.044,.0013,green)
     crop.bulb(radial(p,u,0,-.002),.0038,.005,0x74963a,6,3)
     if(!violet)crop.flower(p,u,.016,j===1?0xffef9d:0xfff6c1,5,0xf3ae17)
     else{
       // The lower petal bears a spur behind the face.
       crop.rod(p,radial(p,u,-.007,-.003),.0026,0x7642b9,.0014)
       for(const d of [-1,1]){
         crop.leaf(p,u+d*2.59,.008,.0055,.011,0x6332ba,'petal')
         crop.leaf(p,u+d*1.2,.01,.005,.003,0x8950da,'petal')
       }
       crop.leaf(p,u,.013,.007,-.004,0x915de1,'petal')
       crop.bulb(p,.0028,.0025,0xffecd7,6,3)
       crop.bulb(radial(p,u,.001,.002),.0014,.0013,0xffc346,5,3)
     }
     nectar.push(p)
   }
   return
 }
 if(name==='Wild garlic'||name==='Chives'){
   const garlic=name==='Wild garlic'
   if(garlic){
     rosette(4,.082,.024,.115,'bay',0x275c30,0x498a38,.012)
   }else{
     for(let j=0;j<12;j++){
       const u=a+j*turn, place=j<3?stand:crop
       const from=j<3?lerp(root,cut,.8):cut, h=(j<3?.09:.203)*(.69+.56*rand())
       const end=radial(from,u,.03+.052*rand(),h)
       const knee=radial(lerp(from,end,.69),u,-.013,.012)
       const col=j%2?0x478362:0x669966
       place.rod(from,knee,.0022,col,.0018,7)
       place.rod(knee,end,.0018,col,.00018,7)
     }
   }
   const p=stalk(a,.021,garlic?.242:.291,.0023,0x77a057)
   // Umbel rays spring from a single point inside the split spathe.
   for(const d of [0,PI])crop.leaf(p,a+d,.018,.0018,-.007,0xc5bf88,'needle')
   const count=garlic?14:51
   for(let j=0;j<count;j++){
     const u=a+j*turn, y=garlic?.16+j/count*.83:-.92+j/count*1.92
     const r=garlic?.032:.019
     const q=radial(p,u,r*Math.sqrt(1-y*y),r*y)
     const ink=garlic?0xfffdf1:[0xcf79bb,0xb05ba6,0xde9dd3][j%3]
     crop.rod(p,q,.0006,garlic?light:0x9b659b,.00036,4)
     if(garlic&&j%3===0)crop.flower(q,u,.009,ink,6,0xb4be5a)
     else{
       crop.bulb(q,garlic?.0028:.004,garlic?.006:.0048,ink,6,4)
       if(!garlic){
         const stamen=lerp(p,q,1.34)
         crop.rod(q,stamen,.00048,0xf4bee3,.00021,3)
         crop.bulb(stamen,.00066,.0008,0xffeed4,4,2)
       }
     }
   }
   nectar.push(radial(p,a,0,garlic?.034:.023))
   return
 }
 if(name==='Fiddleheads'){
   for(let j=0;j<3;j++){
     const u=a+turn*j, place=j===2?stand:crop
     const from=j===2?lerp(root,cut,.78):cut
     const hook=radial(from,u,.045+j*.011,(.146-j*.044)*size)
     const r=.023-.004*j,center=radial(hook,u,-r,0)
     place.rod(from,hook,.0046,0x6c9239,.0037,8)
     for(let k=0;k<8;k++){
       const q=lerp(from,hook,.24+k*.094)
       for(const d of [-1,1])place.leaf(q,u+PI+d*1.17,.012+.0018*k,.0012+.00018*k,.014,
         k<2?0xa17a44:0x76a23a,'oval',.07)
     }
     let prev=hook
     for(let k=1;k<=38;k++){
       const t=k/38,b=t*PI*3.34,radius=r*(1-.88*t)
       const next=radial(center,u,radius*cos(b),radius*sin(b))
       place.rod(prev,next,.0039-.0019*t,0x8abf47,.0038-.0019*t,7)
       if(k%2===0)place.bulb(next,.0043-.0018*t,.004,0x619336,5,3)
       prev=next
     }
   }
   return
 }
 if(name==='Wild fennel'){
   const p=radial(cut,a,.032,.412*size)
   crop.rod(cut,p,.0036,0x799751,.0017,7)
   for(let j=0;j<7;j++){
     const u=a+j*turn, place=j?crop:stand
     const node=j?lerp(cut,p,j*.115):lerp(root,cut,.88)
     const blade=radial(node,u,.049,.073)
     place.rod(node,blade,.0014,0x779e52,.0004)
     for(let k=0;k<7;k++){
       const branch=lerp(node,blade,.26+k*.12)
       const b=u+(k%2?1:-1)*1.21
       const side=radial(branch,b,.022,.019)
       place.rod(branch,side,.00068,0x659154,.00024,4)
       for(let i=0;i<5;i++){
         const s=lerp(branch,side,.24+i*.19)
         place.rod(s,radial(s,b+(i%2?1:-1)*.86,.014,.018+rand()*.013),
           .00058,i%2?0x598254:0x90af4f,.00008,3)
       }
     }
   }
   for(let i=0;i<10;i++){
     const u=a+i*turn,d=.056*Math.sqrt((i+1)/10)
     const hub=radial(p,u,d,.056-d*.37)
     crop.rod(p,hub,.00082,light,.00048,4)
     for(let k=0;k<7;k++){
       const tip=radial(hub,u+k*turn,k?.007:0,k?.008:.011)
       crop.rod(hub,tip,.00036,0xc2ae37,.00024,3)
       crop.bulb(tip,.0027,.0023,0xffd338,5,2)
     }
   }
   nectar.push(radial(p,a,0,.059))
   return
 }
 if(name==='Sorrel'){
   rosette(8,.065,.017,.113,'arrow',0x397a39,0x79a942,.019)
   const tip=radial(cut,a,.026,.355*size)
   crop.rod(cut,tip,.0023,0x9c5943,.0008)
   for(let j=0;j<11;j++){
     const u=a+j*turn, node=lerp(cut,tip,.32+j*.066)
     if(j<3)crop.leaf(node,u,.046,.01,.034,0x719c42,'arrow')
     else{
       const q=radial(node,u,.05-.0035*j,.068-.003*j)
       crop.rod(node,q,.0009,0xa65a46,.00047,4)
       for(let k=0;k<9;k++){
         const s=lerp(node,q,.24+.095*k)
         crop.bulb(radial(s,k*turn,.0017,0),.0026,.0038,
           k<3?0xacb060:k%2?0xae3642:0xd36153,5,3)
       }
     }
   }
   return
 }

 const [h,L,w,dark,pale,stem,margin]=paired[name]
 const thyme=name==='Mountain thyme',savory=name==='Winter savory'
 const sage=name==='Meadow sage',mint=name==='Peppermint'
 const nettle=name==='Nettles', balm=name==='Lemon balm'
 const major=name==='Marjoram'
 function pair(place,node,u,scale,color){
   for(const d of [u,u+PI]){
     const reach=L*scale*(.91+.15*rand())
     const foot=radial(node,d,reach*.16,reach*.15)
     place.rod(node,foot,.0009,stem,.00063,4)
     place.leaf(foot,d,reach,w*scale,reach*(.17+.35*rand()),color,margin,.17)
   }
 }
 // Lipped corollas. For meadow sage the upper lip arches over the lower.
 function floret(p,u,r,col){
   const throat=radial(p,u,r*.69,r*.44)
   crop.rod(p,throat,r*.14,col,r*.25)
   const hood=radial(throat,u,r*.12,r*.38)
   crop.rod(throat,hood,r*.23,col,r*.13)
   crop.bulb(hood,r*.17,r*.19,col,5,2)
   if(sage){
     crop.rod(hood,radial(hood,u,r*.29,-r*.06),r*.14,col,r*.04)
     crop.leaf(throat,u,r*.57,r*.058,-r*.1,0x9f89ee,'petal')
   }else crop.rod(throat,radial(throat,u,r*.43,-r*.05),r*.17,col,r*.1)
 }
 if(sage)rosette(5,.074,.021,.042,'mint',dark,pale)
 else pair(stand,lerp(root,cut,.88),a,.79,dark)
 // Short, woody side shoots stay green when a top sprig is cut.
 if(thyme||savory||major||name==='Oregano'){
   const feet=thyme?7:savory?5:3
   for(let i=0;i<feet;i++){
     const d=a+i*turn,heel=radial(cut,d,.034+.048*rand(),.004)
     const top=radial(heel,d,.012+rand()*.031,h*(.17+.45*rand()))
     stand.rod(cut,heel,.0028,stem,.0018)
     stand.rod(heel,top,.0018,stem,.001)
     for(let k=0;k<6;k++){
       const node=lerp(heel,top,.13+.17*k)
       for(const side of [0,PI]){
         stand.leaf(node,d+k*PI/2+side,L*(.73+.43*rand()),w,L*(.35+.25*rand()),k>3?pale:dark,margin,.17)
       }
     }
   }
 }
 const count=thyme?2:1
 for(let j=0;j<count;j++){
   const u=a+j*PI, tip=radial(cut,u,thyme?.047:major?.048:.022+rand()*.023,h*size*(1-j*.23))
   crop.rod(cut,tip,thyme?.0015:.0024,stem,.00091,4)
   const nodes=thyme?5:savory?9:sage?2:6
   const end=sage?.46:mint?.79:.93
   for(let k=0;k<nodes;k++){
     const t=(k+1)/nodes, node=lerp(cut,tip,t*end), b=u+PI*k/2+.24*t
     pair(crop,node,b,1.12-.49*t*t,k>nodes-3?pale:dark)
     if(nettle&&k>=2&&k<=4)for(const d of [b+.7,b+PI+.7]){
       const elbow=radial(node,d,.02,.004), tail=radial(elbow,d,.018,-.033)
       crop.rod(node,elbow,.0008,green)
       crop.rod(elbow,tail,.00062,green)
       for(let m=0;m<10;m++)crop.bulb(radial(lerp(elbow,tail,m/9),m*turn,.0017,0),
         .0024,.0031,m%2?0xb1b869:0x869346,5,2)
     }
     if(savory&&k>=nodes-3)crop.bulb(radial(node,b,.002,0),.002,.003,0x89633b,5,3)
     if(balm&&k>=nodes-4){
       for(let m=0;m<4;m++)floret(node,b+m*PI/2+.43,.009,0xfff8d7)
       nectar.push(node)
     }
   }
   if(nettle||balm||savory){
     pair(crop,tip,u,.38,pale)
     if(savory)for(const d of [a+1,a-1]){
       const node=lerp(cut,tip,.17), q=radial(node,d,.041,.105)
       crop.rod(node,q,.0012,stem)
       for(let k=1;k<=5;k++)pair(crop,lerp(node,q,k/5),d+k*PI/2,.87,dark)
     }
   }else if(thyme||sage||mint){
     const rings=thyme?2:sage?6:8
     for(let k=0;k<rings;k++){
       const p=lerp(cut,tip,1-(rings-1-k)*(thyme?.063:sage?.087:.022))
       const n=sage?5:6, r=(sage?.019:thyme?.0067:.0074)*(k===rings-1?.77:1)
       for(let m=0;m<n;m++)floret(p,u+k*turn+m*tau/n,r,
         sage?(m%2?0x5632b4:0x7354d7):thyme?0xdc6daa:0xcf93df)
     }
     nectar.push(tip)
   }else{
     // Oregano opens in loose rosy clusters. Marjoram keeps tight green knots.
     const junction=lerp(cut,tip,.77)
     for(let k=0;k<5;k++){
       const b=u+k*turn, p=k?radial(tip,b,major?.017:.031,-.005*k):tip
       if(k)crop.rod(junction,p,.001,stem,.00064)
       crop.bulb(p,.006,major?.011:.006,major?0x98ac65:0x983c63,7,5)
       for(let m=0;m<7;m++){
         const q=radial(p,b+m*turn,.003,m*.0019-.005)
         if(major&&m<4)crop.bulb(q,.0038,.0048,pale,6,3)
         else floret(q,b+m*turn,.0064,major?0xfff8e9:0xf399c1)
       }
     }
     nectar.push(tip)
   }
 }
}
