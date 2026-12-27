import {fit,setting,trim} from './joinsWear.js'
import {shade,shift} from './joinsStock.js'
const {PI,sin,cos}=Math
const gritCorner=w=>191+(w.day*13)%73
const wood=0x9f6a3f,bark=0x65432c,cord=0xb59461,wool=0x9c3728,cream=0xd2b786,
 salt=0xead8b3,hide=0x975537,iron=0x56473c,clay=0x89432e,rock=0x60554e,glaze=0x6e7e7d
function cloth(s,w){
 const {rod,slab,quad,wire,seam}=s
 for(let j=0;j<5;j++){
  const x=170+24*j,y=302,a=setting(w,j)/4095-.5,z=184,t=x+8*a
  rod([x,y,207],[x,y,190],1.67,iron,6,7)
  rod([x,y,190],[t,y+3,z],1.64,iron,6,7)
  rod([t,y+3,z],[t,y+3,z-2],4.32,iron,6,9)
  if(j===3||!w.mark[4]&&j!==0)continue
  const c=[0xa35537,0x88734d,0x765a45,0x8b7756,0x853e27][j]
  wire([[x-3,y-5,191],[x-2,y+3,191],[x+2,y+3,191],[x+4,y-6,191]],.6,bark,3)
  let last
  for(let h=0;h<5;h++){
   const r=h*2.08+2.5,d=Array.from({length:22},(_,n)=>{
    const u=2*PI*n/22,k=r*(1+.13*sin(6*u+j))
    return [x+k*cos(u),y-3-5.8*h+1.34*cos(4*u+j),193+sin(u)*k*.69]
   })
   if(last)seam(last,d,shade(c,1-.055*h),3)
   last=d
  }
  seam(last,last.map(([a,b,d])=>[a*.86+.14*x,b+.22,d*.88+193*.12]),cord,3)
 }
 if(w.mark[4]&&w.avg[0]>2190){
  for(let n=0;n<4;n++){
   const y=137-4*n
   quad([278,y,141-n],[293,y+1,141-n],[292,y-4,140-n],[277,y-4,140-n],n===3?cream:wool,3)
  }
 }
}
function blinds(s,w){
 const {slab,rod,wire,quad}=s
 const k=trim(w,23),v=fit(w,23),c=v===5||v===14?glaze:v===16?cream:0xc9884c
 rod([153,159,205],[218,159,205],1.4,wood)
 if(k===1||k===2){
  for(let j=0;j<5;j++)rod([155,134+j*2,202],[169+j*3,133+j*2,202],1.4,wool,3)
  if(k===2)quad([160,159,202],[184,153,202],[185,121,201],[162,126,201],c,12)
  return
 }
 for(let j=0;j<14;j++){
  const x=155+j*4.2,h=122+(k===3?(j%5)*3:j%2),t=203+sin(j)*.83
  quad([x,158,t],[x+4.3,158,t],[x+5,h+.2,t-1],[x,h,t-1],shade(c,.82+.15*cos(j)),12)
  wire([[x,158,t-.2],[x+2,147,t-.67],[x+.5,h,t-.9]],.22,cream)
 }
}
function boxes(s,w){
 const {slab,oval,rod,wire}=s
 const q=setting(w,9)%8,open=w.avg[0]>1940
 for(let i=0;i<4;i++){
  const y=214+96*(i>>1),z=121+(i%2)*58,part=13+(i>>1),k=trim(w,part),v=fit(w,part)
  const line=(i%2===0)&&k>0&&k<3
  for(const h of [y+1.6,y+94])slab(356,h,z,112,3,57,wood,1,.72)
  for(const d of [z-28,z+28])slab(356,y+48,d,112,91,2.1,bark,1,.45)
  slab(411,y+48,z,2.15,94,56,wood,1,.32)
  slab(301,y+10,z,3,14+q,55,wood,1,.52)
  const c=v===18?0x747545:v===17?wool:v===29?0x818151:cord
  if(!line){
   const used=open?i!==3:i===0
   const count=used?(open?1:3):1
   for(let j=0;j<count;j++)oval(345,y+10+8*j,z+(k===3?-6:0),43,7+j*2,20,shade(c,1-j*.11),3,11,5)
   if(!used)oval(353,y+17,z,26,3,17,cream,3)
  }else{
   for(let j=0;j<5;j++)rod([318+j*18,y+4,z-27],[318+j*18,y+4,z+27],1.6,bark)
   if(k===2)oval(324,y+12,z+15,21,8,8,c,3)
  }
  if(i===3){
   if(w.out===1){
    wire([[276,120,138],[284,138,142],[286,129,154]],[4.3,7,6.3],hide,3,10)
   }else{
    const pts=[[363,332,z],[341,333,z-2],[327,337,z],[309,339,z-2],[296,336,z-4],[286,331,z-4]]
    wire(pts,[9,13,13,14,11,5],hide,3,14)
    wire(pts.map((v,j)=>shift(v,0,3,-[8,12,12,13,11,5][j])),.8,cord,3)
    for(let j=0;j<14;j++)rod([290+j*4.1,339,z-16],[291+j*4.1,341,z-15],.3,cream,3,4)
   }
  }
 }
}
function hearth(s,w){
 const {slab,rod,wire,oval,lathe,dice}=s,k=trim(w,10),v=fit(w,10)
 const tint=v===11?0xa96939:v===37?0xb5896b:v===14?glaze:rock
 if(!k||k===3){
  slab(385,61,202,61,110,3,tint,6,.7,k?.13:0)
  for(let i=0;i<5;i++)rod([360+i*12,112,199],[360+i*12,112,196],1,iron,6)
 }else{
  slab(384,73,204,65,59,1.8,0x442a21,7,0)
  if(k===2)slab(379,21,135,32,38,3,tint,6,.4,.12)
 }
 for(const h of [5,63])slab(381,h,169,62,8,54,rock,0,1.6)
 for(const d of [147,190])slab(381,34,d,52,52,6,rock,0,1.2)
 slab(356,32,169,5,51,41,iron,6,.67)
 slab(353,30,169,2,16,22,0x4a2316,8,.42)
 for(let y=22;y<40;y+=5)rod([351,y,157],[351,y,181],.68,iron,6)
 wire([[390,64,171],[390,84,171],[417,94,175],[426,116,176],[426,251,176],[494,376,197],[506,409,207]],6.7,iron,6,9)
 for(let j=0;j<15;j++){
  const y=4+7*(j/4|0),x=306+j%4*10
  rod([x,y,175+dice()*4],[x+dice(),y,201],3.8,shade(bark,.8+dice()*.4),2,6,3.1)
 }
 lathe(322,146,[[0,0],[0,24,18],[11,23,18],[19,19,16],[22,14,10,-2],[14,10,6,-3],[11,0]],0xafa185,0,15)
 for(let j=0;j<7;j++)wire([[309+j*1.8,19,145],[312+j*2,14,143],[314+j*1.8,12,142]],.34,cream,0,4)
}
function basin(s,w,n,x,y,z){
 const {slab,rod,lathe,oval}=s,k=trim(w,n),v=fit(w,n)
 const h=v===11?0xb9724c:v===37?0xc59775:v===26?0xbe7a2b:bark,r=n===17?12:24
 oval(x,y+.1,z,r+7,.12,r*.92,0x5b4339,11,18,2)
 if(k===1||k===2){
  for(const dx of [-r,r])rod([x+dx,y,z],[x+dx,y+10,z],1.5,wood)
  if(k===2)lathe(x+r,z,[[y,0],[y+1,r*.6],[y+7,r*.56],[y+8,0]],h,0,9)
  return
 }
 lathe(x,z,[[y,0],[y,r*.57,r*.4],[y+4,r*.85,r*.68],[y+11,r,r*.8,k===3?5:0],[y+12,r-2,(r-2)*.8],[y+4,r*.6,r*.42],[y+4,0]],h,0,14)
 oval(x,y+(w.row[0]%24>=12?8:6),z,r*.7,.28,r*.51,glaze,4,13,2)
 if(n===25)slab(x,y-2,z,55,4,45,rock,0,.82)
}
function spin(s,w){
 const {wire,rod,oval,slab,dice,lathe}=s,k=trim(w,16),v=fit(w,16)
 rod([246,214,174],[252,300,170],1.9,wood,1,6,.82)
 rod([250,247,171],[238,258,165],.92,bark)
 oval(249,271,166,12,22,10,wool,3,12,7)
 for(let j=0;j<21;j++){
  const a=j*2.4,t=12*cos(a),u=9*sin(a)
  wire([[247,252,165],[249+t,261,166+u],[250+t,278,165+u],[252,292,169]],.39,shade(wool,.74+dice()*.72),3,4)
 }
 const held=w.visit[0]+(w.done[0]?0:1)>=3&&w.care[0]
 rod([238,258,165],held?[245,235,170]:[236,237,164],.39,wool,3,5)
 if(!held)s.part=1
 rod([236,237,164],[236,216,164],.97,wood)
 lathe(236,164,[[218,0],[218,6],[221,6],[224,3],[229,1.3],[230,0]],wool,3)
 rod([236,223,164],[241,224,164],.65,cream,3)
 s.part=0
 const x=211,d=133
 lathe(x,d,[[214,0],[214,7],[219,10],[222,8],[222,0]],bark,0,11)
 rod([x,222,d],[x,235,d],1.8,iron,6)
 if(k!==1&&k!==2){
  const profile=[[226,12],[227,12],[244,8],[246,8]]
  lathe(x,d,profile,v===14?glaze:v===16?salt:cream,15,12)
  lathe(x,d,[[227,12.2],[229,12.2]],wool,3,12)
  for(let j=0;j<12;j++){
   const a=j*PI/6
   rod([x+12*cos(a),227,d+12*sin(a)],[x+8*cos(a)+(k===3?3:0),246,d+8*sin(a)],.36,cord)
  }
 }else{
  for(const dx of [-15,15])rod([x+dx,214,d],[x+dx,250,d],.84,bark)
  if(k===2)slab(196,221,126,19,11,1,cream,15,.28,-.09)
 }
 s.part=2
 oval(211,242,d,2.6,7,2.7,0x825235,5,8,4)
 s.part=0
}
function garden(s,w){
 const {wire,rod,oval,slab}=s
 rod([-45,212,106],[-20,212,106],2.7,bark)
 oval(-31,226,106,12,14,11,cream,3,13,6)
 for(let j=0;j<8;j++){
  const a=PI*j/4
  oval(-31+6*cos(a),225,106+6*sin(a),6,12,6,shade(salt,1-.025*j),3,7,5)
 }
 for(let i=0;i<5;i++)wire([[-31,234,106],[-31+i,278,106+i*2],[-42+i*2,330,101+i*2],[-36+i,398,102+i*3],[-14,410,98+i*4],[11+i*5,404,98+i*6]],
   [1.6,2.3,1.85,1.33,1,.32],i===1?cord:0x8b8b46,3,5)
 for(let j=0;j<4;j++)for(let i=0;i<5;i++)slab(156,217+j*4.32,96+i*20+j%2*8,10,4,19,shade(rock,.8+.16*i),0,.46)
 rod([155,234,121],[156,293,116],.46,cream,3,4,.16)
 slab(156,235,100,10,3.5,20,0x857567,0,.53)
}
export function lay(s,w){
 if(w.mark[1]||w.mark[4])cloth(s,w)
 if(w.mark[3])blinds(s,w)
 if(!w.mark[4])return
 boxes(s,w);hearth(s,w);spin(s,w);garden(s,w);basin(s,w,17,110,0,167)
}

function food(s,w,x,y,z){
 const {tri,quad,slab,rod,lathe,oval}=s
 slab(x,y+1,z,49,2,43,0x74675c,0,.68)
 const base=y+2,p=(a,k)=>[x+cos(a)*k,base+14*(1-(k/20)**2),z+sin(a)*k]
 for(let j=0;j<22;j++){
  const a=-1.25+j*.225,b=a+.225
  if(j===10||j===11)continue
  tri(p(a,0),p(a,4),p(b,4),0xebbd5a)
  for(let r=4;r<20;r+=4)quad(p(a,r),p(a,r+4),p(b,r+4),p(b,r),0xc48a32)
  for(const q of [j===0||j===12?a:null,j===9||j===21?b:null])if(q!=null){
   for(let r=0;r<16;r+=4)quad([x+r*cos(q),base,z+r*sin(q)],p(q,r),p(q,r+4),[x+(r+4)*cos(q),base,z+(r+4)*sin(q)],0xe3b656)
   tri([x+16*cos(q),base,z+16*sin(q)],p(q,16),p(q,20),0xe3b656)
  }
 }
 rod([x-32,y+.8,z+9],[x-10,y+5,z-24],.71,cord)
 rod([x-32,y+1,z+9],[x-15,y+4,z-25],.55,wood)
 for(let i=0;i<4;i++)oval(x+31+i*2,y+1,z+8-i*2,2,.92,1.4,0xd09b41,0,5,2)
 lathe(x+36,z-6,[[y,7],[y+4,6],[y+6,0]],bark,0,10)
 const k=w.first.find(k=>[23,24,30,32].includes(k%64))
 if(k)oval(x-33,y+3,z+19,4,3,4,k%64===30?0x74293d:0xbe6b34)
}
function slabTop(s,w){
 const {slab,rod,tri,oval,wire}=s,k=trim(w,18),u=trim(w,19),v=fit(w,18)
 const c=v===11?0x965936:v===14?glaze:v===37?0xa68973:rock
 for(const [x,d,r] of [[180,133,17],[275,145,19],[217,183,18.8]]){
  rod([x,21-r,d],[x,21,d],3.2,wood,1,7,4)
  slab(x,((21-r)/2),d,12,21-r,10,cord,1,.3)
 }
 let h=0
 if(k===1||k===2){
  if(k===2)slab(202,13,161,54,4,39,c,0,.87,-.32)
 }else{
  h=26
  slab(229,23,155,118,6,74,c,0,1.56,k===3?.026:0)
  wire([[184,26.36,118],[194,26.36,122],[186,26.36,129]],.63,cream,0,5)
  for(let j=0;j<17;j++){
   const x=172+j*6
   tri([x,25,117.2],[x+2,23,117.2],[x+4,25,117.2],shade(c,.62+j%4*.12))
  }
  food(s,w,228,h,155)
 }
 for(const x of [178,279])slab(x,5,104,7,10,17,wood,1,1)
 if(!u||u===3){
  const r=setting(w,8)%24,c=fit(w,19)===38?iron:wood
  slab(225,12,104,126+r,4.8,21,c,1,.95,u===3?-.04:0)
  for(let i=0;i<5;i++)rod([282,12,97+i*3],[291+r*.5+i,12.6,94+i*4],1.65,bark,1,5,.44)
 }else if(u===2)slab(197,8,105,59,4,16,bark,1,.55,-.13)
 slab(267,126,204,67,21,1.4,0xb88440,0,.42)
 for(let i=0;i<8;i++){
  const x=240+i*7
  oval(x,126,203.3,2.2,4.5,.4,bark,7,6,3)
  oval(x+(i===5?2:i%2?1:-1),122,203.2,1.85,2.3,.51,bark,7,6,3)
 }
}
function line(s,w){
 const {wire,rod,oval,slab}=s
 slab(58,60,197,71,5,22,wood,1,.5)
 basin(s,w,25,58,64,191)
 wire([[59,64,189],[59,55,187],[31,41,184],[-41,39,203]],1.66,cord)
 rod([350,78,145],[408,86,148],.42,bark)
 for(const x of [364,387]){
  const y=78+(x-350)*8/58
  rod([x,y+1,146],[x,y-9,146],.61,wood)
  oval(x,y-9,146,4.8,3,4,cord)
 }
}
function tools(s,w){
 const {rod,slab,wire,oval,lathe}=s,k=trim(w,26),b=trim(w,27)
 slab(91,211,189,76,5,37,bark,1,.66)
 for(const x of [62,120])rod([x,195,205],[x,209,174],1.66,wood)
 for(const x of [62,120]){
  rod([x,214,179],[x,291,182],1.4,wood)
  if(!k||k===3)wire([[x,215,178],[x+3,230,179],[x,283,182]],1.3,k===3?bark:cord)
 }
 slab(91,291,182,62,4,6,wood,1,.5)
 if(!k||k===3){
  for(let i=0;i<18;i++){
   const x=67+i*2.77
   wire([[x,290,181],[x,246,178],[x+1,k===3?223+i:219,177]],.64,i%4===0?wool:cream,3,4)
  }
  for(let j=0;j<9;j++)rod([64,284-j*2,177],[118,284-j*2,178],.78,fit(w,26)===17?wool:cord,3,5)
 }else if(k===2)rod([68,288,182],[84,257,184],1.3,wool,3)
 if(!b||b===3)slab(90,218,180,73,7,27,fit(w,27)===11?hide:rock,0,.78,b===3?-.1:0)
 else if(b===2)slab(70,223,177,23,6,25,rock,0,.6,.3)
 for(let i=0;i<5;i++)slab(79+i*6,b===1||b===2?215.5:223.5,182,3.4,4,6,iron,6,.6)
 if(w.mark[8])for(let j=0;j<7;j++){
  const x=172+15*j,y=w.mark[5]?26:0
  lathe(x,181,[[y,0],[y,3],[y+5,6],[y+5,5],[y+2,0]],j<5?clay:glaze,6,9)
 }
}
function spare(s){
  const {rod,oval}=s
  for(const z of [80,95])rod([138,1,z],[137,15,z],1.45,wood)
  rod([123,1,87],[125,15,87],1.4,bark)
  oval(132,15,87,12.4,2.14,11,wood,1,10,4)
}
export function finish(s,w){
 if(w.mark[5]){
  slabTop(s,w)
  if(w.hand===2){
   const d=gritCorner(w)
   s.rod([181,1,127],[190,1,107],.8,cream,1,5)
   s.oval(d,.8,91,5,1.1,3.1,0xca9b47,0,6,3)
   s.rod([d,1,92],[d+14,1,82],1.3,wood)
   s.oval(d+13,1,83,3.6,1.2,3,wood)
  }else if(w.care[0]){
   s.rod([190,27,132],[191,27,155],.89,wood)
   s.oval(191,27,155,2.93,1.2,4,wood)
  }
 }
 if(w.mark[6])line(s,w)
 if(w.mark[7])tools(s,w)
 if(w.stool)spare(s)
}
