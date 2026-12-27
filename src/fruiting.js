import {radial as tip,lerp} from './flora.js'
const {sin,cos,PI}=Math,tau=PI*2
const rake=(o,p,a,r,n,h,shape='oval',wide=.31,tilt=0)=>{
 for(let i=0;i<n;i++)o.leaf(p,a+i*tau/n,r,r*wide,tilt,h,shape,.12)
}
const wood=0x704635,bough=0x6b5c50,green=0x637637
export function mast(name,i,p,a,stand,crop,rand){
 const beech=name.startsWith('Beech'),hazel=name==='Hazelnuts',pine=name==='Stone pine nuts'
 const center=tip(p,0,0,beech?.018:pine?.023:.029)
 for(let j=0;j<4;j++){
   const r=a+j*1.7
   if(pine){for(let k=0;k<5;k++)stand.leaf(tip(p,r,.04,.006),r+(k-2)*.13,.074,.0011,.004+.012*rand(),k%2?0x3f6142:0x5b7a55,'needle',.1);continue}
   stand.leaf(tip(p,r,.036,.011),r,.049+rand()*.045,.023,.007,rand()>.5?0xa9602c:0x745127,beech?'oval':hazel?'hazel':'elm',.047)
 }
 if(pine){
   // The cone of the stone pine never opens. It falls whole, plum brown with
   // a grey bloom, and the nutcracker breaks it for the seeds.
   const L=.064,W=.0225,at=(t,b,d=1)=>{const w=W*Math.pow(sin(PI*Math.min(1,.1+t*.86)),.62)*d;return tip(center,a+PI/2,cos(b)*w,sin(b)*w,(.5-t)*L)}
   crop.bulb(center,.017,.017,0x3f2c2a,9,6)
   for(let j=0;j<54;j++){
     const t=(j+.5)/54,b=j*2.4,q=at(t,b),e=at(Math.max(0,t-.045),b,1.16)
     crop.bulb(lerp(q,e,.45),.0068*(1-.42*t),.0056*(1-.42*t),j%3?0x6b4a4a:0x7d5a4e,6,3)
     crop.bulb(e,.0021,.0019,j%4?0xa98c78:0xc9b39a,4,2)
   }
   for(let j=0;j<3;j++)crop.bulb(tip(p,a+.6+j*.5,.041+.006*j,.0065),.0062,.0064,[0x5f3722,0x74462a,0x523020][j],8,5,'chestnut',a+j)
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
// Fruit on the low bough of the trail's own trees. See alberi.js.
const orchard={
 'Wild apple':[.0195,.0185,0xbdb04a,0xb5532f,'apple'],
 'Frosted apple':[.0175,.0155,0xa3712f,0x7f4524,'apple'],
 'Briançon plums':[.0135,.0142,0xf0c232,0xe89a2a,'stone']
}
export const fruitTree=name=>!!orchard[name]
const shrub={
 Barberries:['elm',0xcc2417,0x77853a],Crowberries:['needle',0x1b1a22,0x4a6a3a],Gooseberries:['maple',0xa8b24c,0x5f8a37],
 'Sea buckthorn':['needle',0xf08a18,0x93a08a],
 'Rose hips':['hipLeaf',0xda3816,0x819137],Sloes:['oval',0x404569,0xb19a3e],
 Lingonberries:['oval',0xcc1322,0x427039],Bilberries:['elm',0x434675,0x799629],
 'Hawthorn berries':['maple',0xb92014,0x9d652b],Juniper:['needle',0x505679,0x366345],
 'Rowan berries':['elm',0xe63812,0x9a4019],Redcurrants:['maple',0xee182a,0x58812d],
 Cherries:['cherry',0x930b23,0x507429],Elderberries:['elm',0x321a39,0xb3a644],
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
 const barb=name==='Barberries',crow=name==='Crowberries',goose=name==='Gooseberries',thorn=name==='Sea buckthorn'
 const elder=name.startsWith('Elder'),rowan=name==='Rowan berries',cherry=name==='Cherries',currant=name==='Redcurrants'
 const rubus=name==='Blackberries'||name==='Raspberries',bil=name==='Bilberries',lingon=name==='Lingonberries',low=bil||lingon||crow
 const [shape,h,leaf]=shrub[name]||['cherry',0,name==='Wild apple'?0xc4a03a:0x5f8536]
 const high=stone||rowan||elder||cherry||name==='Hawthorn berries'||name==='Sloes'
 const H=(high?.42:straw?.104:crow?.115:low?.174:thorn||barb?.36:.299)*(.81+rand()*.47)
 const joint=tip(p,a,high?.017:.035,H)
 const heel=high?root:p
 const mid=lerp(heel,joint,.6)
 // A side shoot of the tree leaves its bough in a low, uneven bow.
 mid[1]+=high?.034+.03*sin(a*2.3):.022
 if(high){mid[0]+=.034*cos(a*3.1);mid[2]+=.034*sin(a*2.7)}
 if(lingon){
   // Bow the lower shoot without shifting its root or the picking point.
   mid[0]+=.027*cos(1.7*a)
   mid[2]+=.031*sin(1.7*a)
   mid[1]+=.019*sin(2.2*a)
 }
 const stalk=bil?0x61843a:crow?0x6b4a35:barb?0xa9924f:thorn?0x6d645a:goose?0x9a8a6a:straw?0x88943c:rubus?0x834731:high?bough:wood
 stand.rod(heel,mid,high?.0062:.0042,stalk,high?.0042:.003)
 stand.rod(mid,joint,high?.0042:.003,stalk,.0023)
 function blades(from,angle,scale){
   if(rose)return roseSpray(stand,from,angle,.058*scale,rand)
   const compound=elder||rubus||rowan
   const len=(straw?.072:compound?.058:needle?.038:low?.034:.085)*scale
   const wide=straw||currant||goose||name.startsWith('Hawthorn')?.48:needle?.052:rowan?.21:.34
   const hue=lingon?(sin(angle)>.1?0x6f974e:0x41715b):(snow&&!needle&&!low)?0xa16a2e:leaf
   if(compound||straw){
     const n=elder?2:rowan?5:1
     const end=tip(from,angle,n*len*.47,len*.36)
     stand.rod(from,end,.0018,green,.0008)
     for(let u=0;u<n;u++)for(const side of [-1,1])
       stand.leaf(lerp(from,end,.32+.63*(u+1)/n),angle+side*(straw?.99:1.19),len*.91,len*wide,len*(rand()*.51-.19),hue,shape)
     stand.leaf(end,angle,len,len*wide,len*.1,hue,shape)
   }else if(currant||goose||name==='Hawthorn berries'){
     for(let k=-2;k<=2;k++)stand.leaf(from,angle+k*.51,len*(goose?.5:1)*(1-.156*Math.abs(k)),goose?.009:.017,k*.007,hue,'maple')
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
 if(barb||thorn||crow)return special()
 // Barberry hangs in short red strings from a wand with threefold thorns, in
 // tufts of small leaves. Crowberry is a mat of heath. Sea buckthorn has lost
 // its silver leaves by now, the fruit sits on the bare thorny wood.
 function special(){
   if(crow){
     for(let k=0;k<7;k++){
       const b=a+k*2.4,from=lerp(heel,mid,.1+.08*k),end=tip(from,b,.07+.05*rand(),.03+.06*rand())
       stand.rod(from,end,.0017,stalk,.0009)
       for(let u=0;u<40;u++){const q=lerp(from,end,.06+.0235*u);stand.rod(q,tip(q,u*2.4,.0105,.0052),.0011,u%5===3?0x7d8a45:u>32?0x7d9f50:0x4a6f3f,.0005,3)}
       if(k%2===0||k===5)for(let u=0;u<3;u++){const q=tip(lerp(from,end,.62+.13*u),b+u*2.2,.0062,.0052);crop.bulb(q,.0052,.005,u%2?0x1a1920:0x24202c,9,6);crop.bulb(tip(q,0,0,.0047),.0013,.0007,0x5a4a52,4,2)}
     }
     return
   }
   const n=barb?7:9
   for(let k=0;k<n;k++){
     const t=.22+.76*k/n,b=a+k*2.4,base=t<.61?lerp(heel,mid,t/.61):lerp(mid,joint,(t-.61)/.39)
     if(barb){
       for(const d of [-.6,0,.6])stand.rod(base,tip(base,b+d,.013,.005),.0009,0xc2ab6a,.0001,3)
       for(let u=0;u<5;u++)stand.leaf(base,b+(u-2)*.55,.026+.009*rand(),.0064,.012+.012*rand(),[0xa9883a,0x7d8a3c,0xb8702f,0x6f833a][(u+k)%4],'elm',.12)
     }else{
       const end=tip(base,b,.05+.04*rand(),.03+.03*rand());stand.rod(base,end,.0026,stalk,.0003,4)
       for(let u=0;u<9;u++){const q=tip(lerp(base,end,.06+.07*u),u*2.4,.0058,.0015);crop.bulb(q,.0044,.0052,u%3?h:0xf6a52c,7,5);if(u%3===0)crop.bulb(tip(q,0,0,-.005),.0008,.0006,0x5a3a1a,4,2)}
     }
   }
   if(barb)for(let k=0;k<5;k++){
     const b=a+k*2.1,from=k?lerp(mid,joint,1-.17*k):joint,end=tip(from,b,.03,-.058)
     crop.rod(from,end,.0008,0x9c8a45,.0004)
     for(let u=0;u<9;u++){const s=lerp(from,end,.16+.1*u),q=tip(s,b+u*2.4,.0058,-.0052);crop.rod(s,q,.0004,0xa8703a,.0003,3);crop.bulb(tip(q,0,0,-.005),.0036,.0062,u%3?h:0xb01a14,6,5)}
   }else for(let u=0;u<12;u++)crop.bulb(tip(lerp(mid,joint,.5+.045*u),u*2.4,.0062,0),.0045,.0053,u%3?h:0xf6a52c,7,5)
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
   else if(!snow||low)blades(to,b,.8+rand()*.39)
   if(rose||rubus||goose||name==='Sloes'||name.startsWith('Hawthorn'))stand.rod(base,tip(base,b+.7,.012,-.007),.0026,0x6a3421,.00015)
 }
 if(needle||bil)return
 if(rose)return hips(crop,joint,a)
 if(stone){
   const [w,d,gold,blush,kind]=stone,plum=kind==='stone'
   // Plums hang in twos and threes, an apple by itself.
   for(let k=0;k<(plum?3:1);k++){
     const b=a+k*2.1,q=tip(joint,b,plum?.017:.012,-d-.014-.004*k),scale=.9+rand()*.17
     crop.rod(joint,tip(q,0,0,d*.69),.0014,0x765124,.0011)
     crop.bulb(q,w*scale,d*scale,(y,r)=>cos(r-b)+.18*rand()>.55?blush:gold,plum?16:23,plum?11:17,kind,b)
     if(!plum)rake(crop,tip(q,0,0,-d*scale*.914),b,.005,5,wood,'bay',.24,-.003)
   }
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
 for(let k=0;k<(straw?1:goose?6:rubus||cherry?2:low?4:3);k++){
   const b=a+k*2.4,from=goose?lerp(joint,mid,k*.19):joint
   const q=tip(from,b,straw?.005:cherry?.023:.017,cherry?-.062-k*.01:straw?-.02:goose?-.021:-.014-.011*k)
   crop.rod(from,q,.0016,green,.0008)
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
   }else if(goose){
     // Veined like a glass marble, with the dry flower still on it.
     crop.bulb(q,.0098,.0112,(y,t)=>Math.abs(sin(t*4.5))<.2?0xd6d98a:cos(t-b)>.5?0xb98a4a:h,18,10)
     crop.bulb(tip(q,0,0,-.0122),.0015,.0028,0x6b4a2c,5,3)
   }else{
     const radius=low||needle?.009:cherry?.0095:name==='Hawthorn berries'?.0068:name==='Sloes'?.0088:.011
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
