import {radial,lerp} from './flora.js'

const {PI,sin,cos}=Math, tau=2*PI, turn=2.399963
// Height, blade reach and half-width, mature and new leaves, stem, margin.
const paired={
 'Mountain thyme':[.122,.012,.0038,0x466f51,0x779859,0x896053,'oval'],
 'Winter savory':[.235,.026,.0026,0x345b31,0x799644,0x926b49,'oval'],
 'Nettles':[.406,.069,.026,0x2d622d,0x669337,0x7a7645,'nettle'],
 'Meadow sage':[.392,.052,.018,0x436537,0x73934e,0x737f47,'mint'],
 'Horse mint':[.355,.066,.0135,0x5d7d62,0x90a98a,0x8b9474,'mint'],
 'Oregano':[.248,.033,.013,0x4d753b,0x84a14e,0x8e4c4c,'oval']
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
 if(name==='Caraway'){
   // Leaves cut to threads and white umbels on a grooved, branching stem.
   const p=radial(cut,a,.032,.372*size)
   crop.rod(cut,p,.0032,0x7d9a55,.0016,7)
   for(let j=0;j<6;j++){
     const u=a+j*turn, place=j?crop:stand
     const node=j?lerp(cut,p,j*.125):lerp(root,cut,.88)
     const blade=radial(node,u,.056-.004*j,.052)
     place.rod(node,blade,.0014,0x779e52,.0004)
     for(let k=0;k<7;k++){
       const branch=lerp(node,blade,.26+k*.12)
       const b=u+(k%2?1:-1)*1.21
       const side=radial(branch,b,.019-.0016*k,.011)
       place.rod(branch,side,.00068,0x5f8f4c,.00024,4)
       for(let i=0;i<5;i++){
         const s=lerp(branch,side,.24+i*.19)
         place.rod(s,radial(s,b+(i%2?1:-1)*.86,.0085,.006+rand()*.006),
           .00072,i%2?0x55844a:0x7fa352,.00012,3)
       }
     }
   }
   for(let h=0;h<3;h++){
     const top=h?radial(lerp(cut,p,.5+.16*h),a+2.3*h,.048,.082):p
     if(h)crop.rod(lerp(cut,p,.5+.16*h),top,.0016,0x86a05e,.001,5)
     const wide=h?.021:.029,rays=h?7:9
     for(let i=0;i<rays;i++){
       const u=a+i*turn,d=wide*Math.sqrt((i+.6)/rays),hub=radial(top,u,d,.03-d*.22)
       crop.rod(top,hub,.0006,light,.0004,3)
       for(let k=0;k<6;k++){
         const tip=radial(hub,u+k*turn,k?.0052:0,k?.0035:.005)
         crop.rod(hub,tip,.0003,0xaab872,.0002,3)
         crop.bulb(tip,.0025,.0013,k%4?0xfdfaf0:0xf3dfe0,5,2)
       }
     }
   }
   nectar.push(radial(p,a,0,.036))
   return
 }
 if(name==='Yarrow'){
   // Feathers of leaf below, a flat white plate of small daisies on top.
   const feather=(place,node,u,L)=>{
     const end=radial(node,u,L,L*.42)
     place.rod(node,end,.0011,0x7f9a5c,.0004,4)
     for(let k=0;k<11;k++){
       const q=lerp(node,end,.14+.08*k),w=.0125*sin(PI*(.16+.075*k))+.002
       for(const d of [-1,1]){place.rod(q,radial(q,u+d*1.15,w,w*.45),.0009,k>7?0x9db370:0x6c8a53,.0002,3);place.rod(q,radial(q,u+d*.75,w*.75,w*.8),.0008,0x7d995f,.0002,3)}
     }
   }
   for(let j=0;j<6;j++)feather(j<2?stand:crop,j<2?lerp(root,cut,.9):cut,a+j*turn,.078-.005*j)
   for(let h=0;h<2;h++){
     const u=a+h*PI,p=radial(cut,u,.018+.014*h,(.262-.055*h)*size)
     crop.rod(cut,p,.0024,0x8b9a6c,.0016,6)
     for(let k=0;k<4;k++)feather(crop,lerp(cut,p,.2+.17*k),u+k*turn,.034-.004*k)
     for(let i=0;i<15;i++){
       const v=u+i*turn,d=.0315*Math.sqrt(i/15),q=radial(p,v,d,.021-d*.1+.003*rand())
       crop.rod(radial(p,0,0,-.006),q,.0006,0x94a474,.0005,3)
       crop.bulb(radial(q,0,0,-.0018),.0029,.0026,0x90a070,6,3)
       for(let k=0;k<5;k++)crop.bulb(radial(q,v+k*tau/5,.0033,-.0003),.0022,.0007,i%6===3?0xf5dfe4:0xfdfbf3,5,2)
       crop.bulb(q,.0019,.0012,0xe9dfa8,5,2)
     }
     nectar.push(radial(p,0,0,.022))
   }
   return
 }
 if(name==='Lady’s mantle'){
   // Round pleated leaves that hold a bead of water, and foam of small
   // yellow-green stars above them.
   for(let j=0;j<8;j++){
     const u=a+turn*j,place=j<2?stand:crop,from=j<2?lerp(root,cut,.86):cut,t=j/7,R=.036-.012*t
     const hub=radial(from,u,.044-.02*t+.012*rand(),.05+.05*t+.012*rand())
     place.rod(from,hub,.0015,0x8f9f55,.0011,5)
     const dark=j>5?0x93b060:j%2?0x6f9455:0x618649
     for(let k=0;k<9;k++){
       const v=u+(k-4)*.655
       place.leaf(hub,v,R*(1-.06*Math.abs(k-4)*.5),R*.37,R*.31,k%2?dark:0x7a9c5b,'nettle',.05)
     }
     if(j%2===0)place.bulb(radial(hub,0,0,.0024),.0028,.0024,0xe6f2f2,7,4)
   }
   for(let h=0;h<3;h++){
     const u=a+h*turn+.6,p=stalk(u,.03+.012*h,.142+.022*h,.0014,0x9bab5c)
     for(let i=0;i<9;i++){
       const v=u+i*turn,q=radial(p,v,.0195*Math.sqrt(i/9),.012-.0022*i+.008*rand())
       crop.rod(radial(p,0,0,-.012),q,.0005,0xa9b862,.0004,3)
       for(let m=0;m<3;m++){const c=radial(q,v+m*2.1,.0042,.001*m);for(let k=0;k<4;k++)crop.rod(c,radial(c,v+m+k*PI/2,.0036,.0011),.0006,(k+m)%3?0xcfd763:0xb9c94e,.0013,3)}
     }
     nectar.push(p)
   }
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
 const sage=name==='Meadow sage',mint=name==='Horse mint'
 const nettle=name==='Nettles'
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
 if(thyme||savory||name==='Oregano'){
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
   const u=a+j*PI, tip=radial(cut,u,thyme?.047:.022+rand()*.023,h*size*(1-j*.23))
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
   }
   if(nettle||savory){
     pair(crop,tip,u,.38,pale)
     if(savory)for(const d of [a+1,a-1]){
       const node=lerp(cut,tip,.17), q=radial(node,d,.041,.105)
       crop.rod(node,q,.0012,stem)
       for(let k=1;k<=5;k++)pair(crop,lerp(node,q,k/5),d+k*PI/2,.87,dark)
     }
   }else if(thyme||sage||mint){
     const rings=thyme?2:sage?6:11
     for(let k=0;k<rings;k++){
       const p=lerp(cut,tip,1-(rings-1-k)*(thyme?.063:sage?.087:.022))
       const n=sage?5:6, r=(sage?.019:thyme?.0067:.0074)*(k===rings-1?.77:1)
       for(let m=0;m<n;m++)floret(p,u+k*turn+m*tau/n,r,
         sage?(m%2?0x5632b4:0x7354d7):thyme?0xdc6daa:0xcf93df)
     }
     nectar.push(tip)
   }else{
     // Oregano opens in loose rosy clusters.
     const junction=lerp(cut,tip,.77)
     for(let k=0;k<5;k++){
       const b=u+k*turn, p=k?radial(tip,b,.031,-.005*k):tip
       if(k)crop.rod(junction,p,.001,stem,.00064)
       crop.bulb(p,.006,.006,0x983c63,7,5)
       for(let m=0;m<7;m++){
         const q=radial(p,b+m*turn,.003,m*.0019-.005)
         floret(q,b+m*turn,.0064,0xf399c1)
       }
     }
     nectar.push(tip)
   }
 }
}
