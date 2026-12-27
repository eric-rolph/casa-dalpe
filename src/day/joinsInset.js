import {stock,shift,shade,along} from './joinsStock.js'
import {setting,trim,fit,grit} from './joinsWear.js'
import {lay,finish} from './joinsTrim.js'

const {sin,cos,PI,max,min,sqrt,abs}=Math
const ochre=0x976341,old=0x7c5941,ivory=0xc9ae82,larch=0xb8814d,ash=0x7a736b,coal=0x39332f,flax=0xb79468,red=0x8f3926
const skin=[0x916345,0x876047,0x86654b,0x7c5d4a,0x795a42,0x89654a,0x805a3e]
function throat(s){
 const {seam,quad,dice}=s
 const ring=(k,d)=>Array.from({length:72},(_,j)=>{
  const a=j*PI/36,c=cos(a),t=sin(a),v=(.26+dice()*.32)*k
  return [c*(43.7+k*(c>0?68:1.15)+v),260+t*(43.7+k*(t>=0?48:59)+v),d]
 })
 const one=ring(0,-46),two=ring(.2,-36),three=ring(.67,-17),last=ring(1,0)
 seam(one,two,0x665443);seam(two,three,0x66503c);seam(three,last,0x73523b)
 const rect=last.map(([x,h])=>{
  const u=x>0?112:45,v=h>260?92:104,k=1/max(abs(x)/u,abs(h-260)/v)
  return [x*k,260+(h-260)*k,0]
 })
 seam(last,rect,old)
 for(const [x,u,l,h] of [[-45,515,0,156],[-45,515,352,420],[112,515,156,352]]){
  quad([x,l,0],[u,l,0],[u,h,0],[x,h,0],old)
 }
}
function shell(s,w){
 const {quad,slab,tri,dice,oval,wire,rod}=s
 throat(s)
 quad([-45,0,0],[515,0,0],[515,0,210],[-45,0,210],0x805b44)
 quad([-45,420,0],[515,420,0],[515,420,210],[-45,420,210],coal)
 for(const x of [-45,515])quad([x,0,0],[x,420,0],[x,420,210],[x,0,210],0x644330)
 quad([-45,0,210],[515,0,210],[515,420,210],[-45,420,210],0x584131)
 const edge=w.mark[3]?min(514,60+26*w.count[2]+w.stone*14+setting(w,7)%48):-50
 for(let j=0;j<7;j++){
  const h=j*60
  for(let x=-45;x<515;){
   const u=min(515,x+(x===-45&&j%2?59:101)+dice()*58)
   slab((u+x)*.5,h+30,209.4,u-x-1,59,3+dice()*1.4,shade(skin[j],.88+.22*dice()),0,1.38,.012*(dice()-.5))
   x=u
  }
  if(edge>0){
   const k=edge+sin(h*.01)*12
   quad([-45,h,206.8],[k-4,h,206.8],[k+3,h+60,206.8],[-45,h+60,206.8],0xb59872)
   for(let i=0;i<8;i++){
    const y=h+7*i,r=dice()*19+5
    tri([k-11,y,206.6],[k+r,y+3,206.6],[k-11,y+6,206.6],shade(0xb69d78,.84+dice()*.23))
   }
  }
 }
 for(let i=0;i<146;i++){
  const x=-40+dice()*537,h=dice()*416,l=1+dice()**3*18
  tri([x,h,206.42],[x+l,h+2,206.45],[x+l*.4,h+l*.44,206.4],shade(0x614835,.7+.51*dice()),0)
 }
 function wash(x,h,u,y,c=ivory){
  const p=[[x,h,206.1],[u,h,206.1],[u,y,206.1],[x,y,206.1]]
  quad(...p,c)
  for(let i=0;i<28;i++){
   const a=i%4,v=along(p[a],p[(a+1)%4],dice()),m=shift(v,dice()*4-2,dice()*4-2,-.07)
   tri(shift(v,-1.8,-.82,-.06),m,shift(v,2,.5,-.09),shade(c,1-.27*dice()))
  }
 }
 wash(170,20,288,26);wash(300,1,350,150,0xb09165)
 for(let i=0;i<5;i++){
  const x=170+24*i
  quad([x-10,275,206],[x-4,302,206],[x+4,302,206],[x+9,275,206],shade(ivory,.84+i*.035))
  oval(x,302,206,3,4,.22,0xe7c592,0,7,3)
 }
 oval(290,227,205.9,13,13,.4,ivory)
 for(let i=0;i<22;i++){
  const y=53+15*i,x=378+sin(i*.5)*9,r=21+dice()*13+i*.8
  quad([x-r,y,205.4],[x+r,y,205.4],[x+r-2,y+16,205.4],[x-r+4,y+16,205.4],shade(0x503426,.86+i*.043))
 }
 for(let n=0;n<4;n++){
  const x=30*n+30,h=190+6*n
  slab(x+15,h-3.5,199,29.85,5,19,ash,0,.65)
  for(let j=0;j<8;j++){
   const step=k=>h-1.65*sin(k*PI/8),u=x+j*3.75,y=step(j),v=step(j+1)
   quad([u,y,189],[u+3.75,v,189],[u+3.75,v,206],[u,y,206],0xb4a38a)
   quad([u,y,189],[u+3.75,v,189],[u+3.75,h-3,189],[u,h-3,189],0x8e7e68)
  }
 }
 tri([0,184,205],[30,184,205],[30,183,194],ash)
 for(const x of [5,22])wash(x,0,x+2.4,179)
 for(let h=8;h<180;h+=11)wash(5,h,23,h+1.2,0xb39872)
 slab(185,140,204.5,61,9,3,0xdfca9a,10,1.45)
 for(let i=0;i<28;i++){
  const h=260+dice()*156,x=454+(h-260)*.34
  tri([x,h,205],[x+6,h+3,205],[x+7,h+8,205],0x402d23,11)
 }
 slab(332.5,209.5,107,365,8.7,201,0x856047,1,2.1)
 if(w.lip[0]){
  slab(151,216.5,107,3.1,7.1,199,ochre,1,.64)
  for(let i=0;i<4;i++)rod([149,216,20+i*56],[156,216,20+i*56],.79,coal,6)
 }
 for(let i=0;i<6;i++){
  const x=170+56*i
  rod([x,199,204],[x,205,60],2.6,old,1,7)
  rod([x,205,74],[x,207,6],2.6,0x9f7556,1,7)
 }
 for(let k=0;k<4;k++){
  const x=172,y=213.97+k*.03,h=21-3*k
  oval(x,y,41,h,.12,h*.6,shade(0xe1bd87,.85+k*.04),1,22,3)
 }
 if(w.after&&w.after<w.day||w.mark[9])wire([[167,214,39],[165,219,41],[169,228,40],[172,230,39]],[6,5.9,4.7,2.6],0xbbb3a3,0,8)
 for(let j=0;j<55;j++)oval(263+58*dice(),214,180+dice()*21,.8+dice(),.7+dice()*2,1,ivory,0,4,2)
 if(w.heat>=2)for(let i=0;i<26;i++){
  const x=-10+14*i,z=83+15*cos(i*.55)+(i%2?4:-4)
  oval(x,.16,z,4.3,.13,1.6,i<21?0x9a7458:old,0,7,2)
  oval(x-4,.2,z,1.45,.12,1.42,0xa17a5f,0,6,2)
 }
}
function rail(s,w){
 const {quad,slab,rod,seam,wire,dice}=s
 const a=trim(w,4),b=trim(w,6),turns=2.8+setting(w,5)%110*.008,phi=2*PI*turns,n=130
 const step=(t,r,y=0)=>[3+r*cos(t*phi),3+t*181+y,170+r*sin(t*phi)]
 let prev
 for(let i=0;i<=n;i++){
  const t=i/n,r=21+dice()*.85,strip=[step(t,5),step(t,r),step(t,r,-1.37),step(t,5,-1.37)]
  if(prev)seam(prev,strip,larch,1)
  prev=strip
 }
 for(let j=0;j<3;j++)slab(37,1.6+3.12*j,134+j*3,24+j,3,9,old,1,.5,j*.02)
 rod([3,0,170],[3,187,170],4.5,old,1,9)
 for(let i=0;i<=20;i+=2){
  const t=i/20
  rod(step(t,20),step(t,20,17.6),.68,0x66432a,1,5)
 }
 const cord=fit(w,4),tint=cord===38?0x695349:cord===8?red:cord===9?larch:flax
 for(let j=0;j<3;j++)for(const [a0,b0] of [[0,.46],[.46,1]]){
  if(a0===0&&(a===1||a===2))continue
  const path=[]
  for(let i=0;i<=48;i++){
   const t=a0+(b0-a0)*i/48,v=i*.91+j*2*PI/3
   path.push(step(t,20+.49*cos(v),17.6+.52*sin(v)-(a===3?3.8:1.3)*abs(sin(t*PI*10))))
  }
  wire(path,.48,tint,3,4)
 }
 if(a===1||a===2){
  rod([24,1,132],[60,1,115],.96,old,1,5,.33)
  if(a===2)wire([step(.46,20,17),step(.46,20,6),[24,32,157],[47,2,144]],[.96,.94,.91,.75],flax,3)
 }
 const length=min(235,100+w.count[0]*18)
 for(let x=275;x<275+length-3;x+=37){
  const width=min(36,275+length-x)
  slab(x+width/2,101,174,width,7.8,68,shade(old,.86+dice()*.24),1,1.3)
  for(let i=0;i<3;i++)rod([x+width*.5,104.91,151+i*16],[x+width*.5,105.12,151+i*16],1.4,coal,7,5)
  if(x===275||x+37>=275+length)rod([x+3,20,204],[x+3,97,147],2.7,old,1,6)
 }
 const tip=275+length-4
 for(const x of [276,tip,...(length>117?[tip-48]:[])]){
  rod([x,101,143],[x+1,142+dice()*4,143],1.8,old,1,5,.62)
  for(let i=0;i<3;i++)rod([x-2,134+i,142],[x+2,134+i,142],.58,flax,3,4)
 }
 if(b===1||b===2){
  if(b===2)rod([276,136,143],[309,116,139],1.35,larch)
  rod([266,.7,187],[280,.8,188],.58,old)
 }else wire([[276,136,143],[309,b===3?118:133,143],[tip,136,143]],1.23,fit(w,6)===38?coal:larch)
}
function early(s,w){
 const {slab,rod,oval,wire,dice,tri}=s
 if(w.mark[1]){
  for(let n=0;n<3;n++){
   const x=61+n*34,z=99+n%2*37
   for(let j=0;j<18;j++){
    const a=j*2.4,r=13-j*.53,y=1+floorLayer(j)
    const u=x+cos(a)*r,d=z+sin(a)*r
    if(n===1)rod([u-4,y,d],[u+4,y+1,d+3],1.1,larch,1,4,.54)
    else oval(u,y,d,1+dice()*2.8,1.5,2.66,n?red:ash,0,5,2)
   }
  }
  rod([157,6,189],[169,64,201],1.18,larch)
  for(let j=0;j<21;j++)rod([157,14,189],[150+dice()*15,.8,186+dice()*5],.46,shade(flax,.71+.51*dice()),1,4,.17)
  for(let h=12;h<=15;h++)rod([153,h,188],[160,h,188],.48,coal)
  slab(291,215.5,187,35,3,27,ash)
  slab(290,226,187,22,18,16,0xe2d3b4,0,2.2)
  for(let i=0;i<20;i++)oval(281+dice()*17,234,181+dice()*12,2.3,dice()*2+1,2,0xe1d2b1,0,5,2)
  slab(43,355,204,161,61,1.2,larch,1,.2)
  for(let i=0;i<min(32,w.day-1);i++){
   const x=117-i*4.8,v=w.row[i],h=337+9*(v%4)+5*(v%12>>2)+(v%24>=12?5:0)
   tri([x-1,h-1,203.2],[x+1,h+3,203.2],[x+1,h-2,203.2],coal)
  }
  const y=338+w.season*11+(w.bank?7:0)
  wire([[235,354,202],[202,354,202],[176,352,202],[144,(y+354)/2,202],[119,y,202]],[2.9,2.25,1.65,.86,.32],old)
  for(let i=0;i<4;i++)rod([184+i*13,353,202],[185+i*13,359,201],.9,old,1,5,.48)
  rod([232,354,207],[232,354,196],2.4,coal,6)
 }
 if(w.mark[2])rail(s,w)
 if(w.mark[3]){
  const lim=min(40,w.count[1]*4+12)
  for(let i=0;i<lim;i++){
   const j=i>>3,x=(i%8)*65-32+(j%2?29:0)
   slab(x+28,-1.82,j*41+21,62,3.85,40,shade(ash,.78+dice()*.38),0,1.55)
  }
  const x=-36+(setting(w,6)%10)*.38
  rod([-36,0,196],[x,94,201],6.3,old,1,5)
  rod([x-5,87,197],[x+5,88,196],.46,coal)
  wire([[278,392,205],[274,380,203],[279,366,202]],[.48,.45,1.1],flax)
  for(let j=0;j<15;j++)rod([279,365,202],[274+dice()*10,350+dice()*2,198+dice()*4],.58,ivory,3,4,.3)
 }
}
const floorLayer=i=>i<11?0:i<16?2:4
export function* build(w,i=0){
 const s=stock(grit(w.mark[0],i,18))
 shell(s,w);yield
 if(!i){
  early(s,w);yield
  lay(s,w);yield
  finish(s,w);yield
 }else{
  const {slab,rod,wire,oval}=s
  const d=w.choice
  if(d===3)slab(225,210,64,557,417,18,0x92816a,0,3)
  else{
   for(let n=0;n<4;n++)slab(42+n*27,12+n*12,175,26,5.5,24,ash,0,1)
   rod([48,0,167],[48,97,165],1.9,old)
   slab(219,32,145,102,8,70,ash,0,2)
   for(const x of [173,265])for(const z of [122,169])rod([x,0,z],[x,31,z],2.1,larch)
   if(d===1||d===2){
    slab(86,14,132,88,9,42,larch,1,1)
    for(const x of [52,120])slab(x,6,132,7,12,37,old,1,1)
    oval(86,24,132,43,7.5,18,d===1?0xa46b47:0x95724b,3,14,7)
    if(w.out)for(let j=0;j<6;j++)wire([[59+j*10,30,119],[59+j*10,31,137],[59+j*10,29,145]],.48,flax,3)
    for(let j=0;j<(d===2?6:2);j++)oval(195+j*11,39,138,4,3,5,d===1?red:ivory)
    if(w.out)for(let x=98;x<146;x+=6)rod([x,199,204],[x+1,210,204],.67,ivory)
   }
  }
 }
 if(w.loose[i]===3){
  for(let k=0;k<8;k++)s.oval(0,221+k*11,-14,52,10,19,shade(red,.8+.21*s.dice()),3,14,7)
 }
 return s.end()
}
export function carve(w,i=0){
 const steps=build(w,i)
 let g
 do{g=steps.next()}while(!g.done)
 return g.value
}
