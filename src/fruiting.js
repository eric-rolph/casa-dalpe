import {radial as tip,lerp} from './flora.js'
const {sin,cos,PI}=Math,tau=PI*2
const rake=(o,p,a,r,n,h,shape='oval',wide=.31,tilt=0)=>{
 for(let i=0;i<n;i++)o.leaf(p,a+i*tau/n,r,r*wide,tilt,h,shape,.12)
}
const wood=0x704635,green=0x637637
export function mast(name,i,p,a,stand,crop,rand){
 const beech=name.startsWith('Beech'),hazel=name==='Hazelnuts',nut=name==='Walnuts'
 const center=tip(p,0,0,beech?.018:nut?.026:.029)
 for(let j=0;j<4;j++){
   const r=a+j*1.7
   stand.leaf(tip(p,r,.036,.011),r,.049+rand()*.045,.023,.007,rand()>.5?0xa9602c:0x745127,beech?'oval':hazel?'hazel':'elm',.047)
 }
 if(nut){
   // Paired shell halves, with a raised longitudinal seam and corrugation.
   crop.bulb(center,.024,.025,0xbc8247,28,14,'walnut')
   for(let j=0;j<24;j++){
     const ring=t=>tip(center,a,.025*cos(t*tau/24),.025*sin(t*tau/24))
     crop.rod(ring(j),ring(j+1),.0016,0x865129,.0016)
   }
   if(!(i%2))stand.bulb(tip(p,a,.069,.018),.024,.021,0x523c25)
 }else if(hazel){
   for(let j=0;j<6;j++)stand.leaf(tip(p,0,0,.005),a+j*1.047,.025,.012,.029,0x9a9e38,'hazel',-.18)
   for(const side of [-1,1]){
     const q=tip(center,a,.012*side,-.003)
     crop.bulb(q,.013,.016,0xad5725,14,10,'chestnut')
     crop.bulb(tip(q,0,0,-.012),.011,.004,0xdeb777)
     crop.rod(tip(q,0,0,.013),tip(q,0,0,.018),.0028,0x472011,.0006)
   }
 }else{
   const h=beech?.032:.055
   for(let j=0;j<4;j++){
     const r=a+j*PI/2
     stand.leaf(tip(p,0,0,.003),r,h,h*.48,h*.59,beech?0x935a29:0xb7a656,'oval',-.27)
     for(let k=0;k<(beech?12:42);k++){
       const u=.16+.77*rand(),z=(rand()-.5)*.71
       const at=tip(p,r,h*u,.004+h*u*.55-h*.27*sin(u*PI),z*h*sin(PI*u))
       stand.rod(at,tip(at,r+z*1.5,h*(beech?.14:.32),h*rand()*.27),.00094,k%3===1?0xd6b367:0x886128,.00009,3)
     }
   }
   for(const sign of [-1,1]){
     const q=tip(center,a,(beech?.011:.018)*sign,.003)
     crop.bulb(q,beech?.0105:.019,beech?.017:.022,t=>t<-.64?0xd7a061:beech?0x913d18:0x7b3017,18,10,beech?'mast':'chestnut',a)
     crop.rod(tip(q,a,0,beech?.014:.02),tip(q,a,.001,beech?.019:.027),.003,0xcf9e74,.0003)
   }
 }
}
// Fruit on the low branches of old garden trees.
const orchard={
 'Wild quince':[.052,.057,0xc7a62f,0xecc64f,'quince'],
 'Russet apple':[.043,.042,0xbb8736,0x9a4d20,'apple'],
 'Wild pear':[.028,.043,0xa59737,0xad6331,'pear'],
 Medlar:[.026,.025,0x9f592b,0xc07941,'medlar'],
 'Crab apple':[.021,.019,0xdcad28,0xcd3422,'apple'],
 Persimmon:[.052,.045,0xeb5716,0xfa8620,'apple'],
 'Wild plums':[.021,.031,0x493452,0x684877,'stone'],
 Apricot:[.033,.034,0xf8a12f,0xe76723,'stone']
}
export const fruitTree=name=>!!orchard[name]
const shrub={
 'Rose hips':['hipLeaf',0xda3816,0x819137],Sloes:['oval',0x404569,0x69782c],
 Lingonberries:['oval',0xcc1322,0x427039],Bilberries:['elm',0x434675,0x799629],
 'Hawthorn berries':['maple',0xb92014,0x9d652b],Juniper:['needle',0x505679,0x366345],
 'Rowan berries':['elm',0xe63812,0x9a4019],Redcurrants:['maple',0xee182a,0x58812d],
 Cherries:['cherry',0x930b23,0x507429],Elderberries:['elm',0x321a39,0x5c752b],
 Elderflower:['elm',0xfff8c9,0x668b2d],Blackberries:['bramble',0x2e172e,0x637529],
 Raspberries:['bramble',0xcf1437,0x477830],'Wild strawberry':['strawberry',0xd82b1e,0x53842a]
}
export const berry=name=>!!shrub[name]&&name!=='Elderflower'
// Keep the same random samples as the other compound leaves and fruit.
// The trail seed also determines the height of the next cane.
const roseGreens=[0x617632,0x849036,0x567134,0x9a963d,0x768738,0x58743c]
function roseSpray(stand,from,b,len,rand){
 const end=tip(from,b,len*1.56,len*(.05+.19*sin(b*2)))
 stand.rod(from,end,.00155,0x7d8138,.00068)
 for(let u=0;u<3;u++){
   const node=lerp(from,end,.22+.275*u)
   for(const side of [-1,1]){
     const phase=3*b+side+u*2.39
     const dir=b+side*(1.31-.16*u+.09*cos(phase))
     const reach=len*(.69+.086*u+.06*sin(phase))
     const petiole=tip(node,dir,.004,.0007)
     stand.rod(node,petiole,.00074,0x949346,.0005,4)
     const dye=roseGreens[Math.floor(2.99+2.98*sin(phase))]
     stand.leaf(petiole,dir,reach,reach*(.302+.026*cos(phase)),len*(rand()*.46-.24),dye,'hipLeaf',.155+.063*cos(phase))
   }
 }
 stand.leaf(end,b,len,len*.3,len*.04,0x778634,'hipLeaf',.12+.08*sin(b))
}
function hips(crop,joint,a){
 for(let k=0;k<3;k++){
   const b=a+k*2.4
   const r=.0114+.0012*cos(b*3),d=.0164+.0019*sin(3*b)
   const elbow=tip(joint,b,.019,.029-.004*k)
   const neck=tip(joint,b,.025+.002*cos(b),.012-.008*k)
   const q=tip(neck,b,0,-d)
   const socket=tip(neck,b,0,-.0006)
   let prev=joint
   for(let n=1;n<=5;n++){
     const t=n/5
     const next=lerp(lerp(joint,elbow,t),lerp(elbow,socket,t),t)
     crop.rod(prev,next,.00153-.00011*n,n<4?0x717230:0x947336,.00145-.00011*n)
     prev=next
   }
   const warm=sin(2*b)>.12
   crop.bulb(q,r,d,(y,t)=>{
     const light=.6*y+.52*cos(t-b)+.12*sin(3*t+y*6)
     if(y<-.88)return 0x7c2614
     if(light<-.24)return warm?0xc93412:0x9e1f19
     if(light>.54)return warm?0xff762c:0xf54b1c
     return warm?0xef531c:0xd72b19
   },12,9,'hip',b)
   const end=tip(q,b,0,-d*.966)
   crop.bulb(end,r*.36,.0022,0x452117,7,4)
   for(let j=0;j<5;j++){
     const dir=b+j*tau/5
     crop.leaf(end,dir,r*(.6+.17*sin(dir*3)),.0015,-.0045+.002*cos(dir),j%2?0x65391e:0x472719,'bay',-.27)
   }
 }
}
// Sky reflected by the waxy upper cheek, with a dark wine underside.
// Paint the existing rings so the picked berries keep the same bounds.
function lingonSkin(y,angle){
 const glint=.76*y+.65*Math.sqrt(Math.max(0,1-y*y))*cos(angle-.93)
 return glint>.94?0xffd3b5:glint>.78?0xff7851:y>.12?0xff352b:y>-.6?0xe31a30:0x8a1635
}
export function woody(name,i,p,a,stand,crop,rand,nectar,root,snow){
 const stone=orchard[name],rose=name==='Rose hips',needle=name==='Juniper',straw=name==='Wild strawberry'
 const elder=name.startsWith('Elder'),rowan=name==='Rowan berries',cherry=name==='Cherries',currant=name==='Redcurrants'
 const rubus=name==='Blackberries'||name==='Raspberries',bil=name==='Bilberries',lingon=name==='Lingonberries',low=bil||lingon
 const [shape,h,leaf]=shrub[name]||[stone[4]==='quince'?'oval':'cherry',0,0x759136]
 const high=stone||rowan||elder||cherry||name==='Hawthorn berries'||name==='Sloes'
 const H=(high?.42:straw?.104:low?.174:.299)*(.81+rand()*.47)
 const joint=tip(p,a,high?.017:.035,H)
 const heel=high?root:p
 const mid=lerp(heel,joint,.6)
 mid[1]+=high?.135:.022
 if(lingon){
   // Bow the lower shoot without shifting its root or the picking point.
   mid[0]+=.027*cos(1.7*a)
   mid[2]+=.031*sin(1.7*a)
   mid[1]+=.019*sin(2.2*a)
 }
 const stalk=bil?0x61843a:straw?0x88943c:rubus?0x834731:wood
 stand.rod(heel,mid,high?.013:.0042,stalk,high?.006:.003)
 stand.rod(mid,joint,high?.006:.003,stalk,.0023)
 function blades(from,angle,scale){
   if(rose)return roseSpray(stand,from,angle,.058*scale,rand)
   const compound=elder||rubus||rowan
   const len=(straw?.072:compound?.058:needle?.038:low?.034:.085)*scale
   const wide=straw||currant||name.startsWith('Hawthorn')?.48:needle?.052:rowan?.21:.34
   const hue=lingon?(sin(angle)>.1?0x6f974e:0x41715b):(snow&&!needle&&!low)?0xa16a2e:leaf
   if(compound||straw){
     const n=elder?2:rowan?5:1
     const end=tip(from,angle,n*len*.47,len*.36)
     stand.rod(from,end,.0018,green,.0008)
     for(let u=0;u<n;u++)for(const side of [-1,1])
       stand.leaf(lerp(from,end,.32+.63*(u+1)/n),angle+side*(straw?.99:1.19),len*.91,len*wide,len*(rand()*.51-.19),hue,shape)
     stand.leaf(end,angle,len,len*wide,len*.1,hue,shape)
   }else if(currant||name==='Hawthorn berries'){
     for(let k=-2;k<=2;k++)stand.leaf(from,angle+k*.51,len*(1-.156*Math.abs(k)),.017,k*.007,hue,'maple')
   }else stand.leaf(from,angle,len,len*wide,rand()*len*.41-len*.14,hue,shape)
 }
 if(needle){
   for(let k=0;k<12;k++){
     const b=a+k*2.4
     const foot=lerp(heel,mid,.07+.079*k),end=tip(foot,b,.052+.082*rand(),.057+rand()*.087)
     stand.rod(foot,end,.0037,wood,.0013)
     for(let u=0;u<9;u++)rake(stand,lerp(foot,end,.08+.113*u),b+u*1.05,.032,3,u>6?0x729278:0x315849,'needle',.065,.019)
   }
 }
 const count=high?8:needle?15:straw?4:9
 for(let j=0;j<count;j++){
   // Leave the upper fork clear of the hanging hips.
   const t=(j+.38)/count*(rose?.769:1),b=a+2.39*j+i
   const base=straw?p:t<.61?lerp(heel,mid,t/.61):lerp(mid,joint,(t-.61)/.39)
   const to=tip(base,b,straw?.051:high?.048:lingon?.041-.018*t:.018,straw?.055:lingon?.011+.007*sin(b):.023)
   stand.rod(base,to,.0017,straw?green:stalk,.001)
   if((bil||needle)&&j>=count-5&&j%2===0){
     const q=tip(base,b+.28,needle?.014:.019,needle?.008:-.013)
     crop.rod(base,q,.001,green,.0008)
     crop.bulb(q,needle?.0064:.0087,needle?.0065:.008,h,13,10)
     if(bil){
       const crown=tip(q,0,0,-.007)
       crop.bulb(crown,.0037,.001,0x292238,8,3)
       rake(crop,crown,b,.0042,5,0x777591,'oval',.28,-.002)
     }
   }
   if(needle)rake(stand,base,b,.042,3,0x497362,'needle',.043,.021)
   else if(!snow||low||j===2&&name==='Medlar')blades(to,b,.8+rand()*.39)
   if(rose||rubus||name==='Sloes'||name.startsWith('Hawthorn'))stand.rod(base,tip(base,b+.7,.012,-.007),.0026,0x6a3421,.00015)
 }
 if(needle||bil)return
 if(rose)return hips(crop,joint,a)
 if(stone){
   const [w,d,gold,blush,kind]=stone
   const q=tip(joint,a,.014,-d-.024),scale=.9+rand()*.17
   crop.rod(joint,tip(q,0,0,d*.69),.0024,0x765124,.0017)
   crop.bulb(q,w*scale,d*scale,(y,r)=>cos(r-a)+.18*rand()>.55?blush:gold,23,17,kind,a)
   if(name==='Persimmon')rake(crop,tip(q,0,0,.034*scale),a,.037,4,0x616025,'oval',.38,.004)
   if(kind==='medlar'){
     const apex=tip(q,0,0,-d*.89)
     crop.bulb(apex,.014,.005,0x482213)
     rake(crop,apex,a,.023,5,0x6c321a,'bay',.18,-.014)
   }else if(kind!=='stone')rake(crop,tip(q,0,0,-d*scale*.914),a,.008,5,wood,'bay',.24,-.004)
   return
 }
 if(elder||rowan){
   const light=name==='Elderflower'
   const color=light?0xa7b05d:rowan?0xa24b2c:0xa93846
   for(let j=0;j<6;j++){
     const b=a+j*2.4,spoke=tip(joint,b,.025+.009*j,light?.034:-.043)
     crop.rod(joint,spoke,.0019,color,.0012)
     for(let k=0;k<(light?6:4);k++){
       const u=tip(spoke,b+k*2.4,.022*rand(),(light?1:-1)*(.014+.011*rand()))
       crop.rod(spoke,u,.00078,color,.00044,3)
       if(light)crop.flower(u,k,.0068,h,5,0xe6c16d)
       else crop.bulb(u,rowan?.009:.007,rowan?.009:.0065,h,7,5)
     }
   }
   if(light)nectar.push(tip(joint,0,0,.054))
   return
 }
 if(currant){
   const end=tip(joint,a,.028,-.149)
   crop.rod(joint,end,.0017,green,.0008)
   for(let j=0;j<11;j++){
     const u=lerp(joint,end,.12+.085*j),q=tip(u,a+j*2.4,.014,-.008)
     crop.rod(u,q,.00075,green)
     crop.bulb(q,.009,.01,h,8,7)
     crop.bulb(tip(q,0,0,-.0096),.0017,.0014,wood,4,3)
   }
   return
 }
 for(let k=0;k<(straw?1:rubus||cherry?2:low?4:3);k++){
   const b=a+k*2.4
   const q=tip(joint,b,straw?.005:cherry?.023:.017,cherry?-.062-k*.01:straw?-.02:-.014-.011*k)
   crop.rod(joint,q,.0016,green,.0008)
   if(rubus){
     for(let m=0;m<42;m++){
       const f=1-2*m/42
       const pt=tip(q,m*2.4,.012*Math.sqrt(1-f*f)*(1+f*.19),f*.018)
       crop.bulb(pt,.0056,.0057,m%8?h:name==='Blackberries'?0x4d2441:0xae1028,6,4)
       if(m%3===1)crop.rod(pt,tip(pt,m*2.4,.007,.003),.00039,0xe2bb78,.00009,3)
     }
     rake(crop,tip(q,0,0,.018),b,.015,5,0x729237,'bay',.24,.005)
   }else if(straw){
     crop.bulb(q,.014,.019,h,18,14,'strawberry')
     for(let j=0;j<56;j++){
       const f=1-2*(j+.5)/56
       crop.bulb(tip(q,j*2.4,.014*Math.sqrt(1-f*f)*(1+.47*f),f*.019),.00082,.00148,0xf5be59,5,3)
     }
     rake(crop,tip(q,0,0,.017),b,.015,6,green,'bay',.27,.001)
   }else{
     const radius=low||needle?.009:cherry?.014:.011
     crop.bulb(q,radius,radius,lingon?lingonSkin:h,12,9,'',b)
     if(!cherry){
       const end=tip(q,0,0,-radius*.94)
       crop.bulb(end,radius*.32,.0019,0x472727,7,4)
       if(bil)rake(crop,end,b,radius*.69,5,0x48476e,'bay',.22,-.003)
     }
   }
 }
 if(straw){
   const bud=tip(joint,a+.9,.067,.014)
   stand.rod(mid,bud,.0014,green)
   stand.flower(bud,a,.014,0xfffbee);nectar.push(bud)
 }
}
