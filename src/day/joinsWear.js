const {min,max,round,floor,imul}=Math
const signs='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
const rows=(n,v=0)=>Array(n).fill(v)
const span=(a,h)=>(Number.isFinite(a)?min(h,max(0,round(a))):0)
export function grit(a,b=0,c=0){
 let n=imul(a+1,0x9e3779b1)^imul(b+13,0x85ebca6b)^imul(c+31,0xc2b2ae35)
 n=imul(n^(n>>>16),0x7feb352d);n=imul(n^(n>>>15),0x846ca68b)
 return (n^(n>>>16))>>>0
}

// Fixed widths, low digits first. Days at the head of each history are exact.
const a={
 day:4,season:1,run:1,replies:2,last:4,stool:4,flare:4,after:4,thaw:4,once:4,
 bank:1,heat:3,sweep:1,boards:2,stone:2,draw:2,cuts:2,share:2,meals:3,works:2,
 wet:1,streak:1,seal:1,fill:1,choice:1,cold:2,out:1,ford:1,cross:1,
 noise:1,lit:1,side:1,hand:1,strike:1,ticks:1,rounds:2,rowAt:1,film:1,cured:1,lip:[2,1],
 mark:[10,4],row:[160,1],eve:[160,1],first:[12,2],gap:[2,2],turn:[2,2],good:[2,2],
 visit:[2,2],lastOpen:[2,4],tilt:[2,1],care:[2,1],loose:[2,1],done:[2,1]
}
const b={
 count:[40,1],place:[40,1],seen:[40,4],form:[10,2],avg:[5,2],
 piece:[28,1],since:[28,4],until:[28,4],want:1,start:4,try:1,next:4,order:2,
 src:1,trim:1,stock:[5,1]
}
const form=[a,b].map(o=>Object.entries(o).map(([k,n])=>[k,...(Array.isArray(n)?n:[0,n])]))
function stream(w,t,s){
 let i=0,out=''
 for(const [k,n,d] of t){
  if(n&&s!==undefined)w[k]=rows(n)
  for(let j=0;j<(n||1);j++){
   if(s===undefined){
    let v=span(n?w[k][j]:w[k],64**d-1)
    for(let l=0;l<d;l++){out+=signs[v&63];v>>>=6}
   }else{
    let v=0
    for(let l=0;l<d;l++)v+=signs.indexOf(s[i++])*64**l
    if(n)w[k][j]=v;else w[k]=v
   }
  }
 }
 return s===undefined?out:i===s.length
}
export function blank(day=1,season=0){
 const w={}
 for(const t of form)for(const [k,n] of t)w[k]=n?rows(n):0
 w.day=day;w.season=season;w.mark[0]=day;w.avg=[500,1990,1800,2700,1300]
 return w
}
export function pack(w){
 return [1,w.day,stream(w,form[0]),stream(w,form[1])]
}
export function read(raw){
 if(!Array.isArray(raw)||raw[0]!==1||!Number.isSafeInteger(raw[1])||raw[1]<1)return null
 const w={}
 for(let j=0;j<2;j++){
  const s=raw[j+2]
  if(typeof s!=='string'||s.length>1200||/[^\w-]/.test(s)||!stream(w,form[j],s))return null
 }
 if(w.day!==raw[1]||w.season>3||w.choice>3||w.cured>1||w.lip.some(n=>n>1)||w.film>3||w.ticks>5||w.rowAt>2||w.seal>2||w.run>3||w.want>28||w.try>40||w.src>40||w.out>2||w.bank>2||
    w.gap.some(n=>n>95)||w.turn.some(n=>n>359)||w.piece.some(n=>n>41)||w.loose.some(n=>n>3)||
    w.want&&joint[w.want-1]<0||!w.want&&(w.try||w.src)||w.stock.some(k=>k>1))return null
 return w
}
export const months=['autumn','winter','spring','summer']
export const cut=['larch','slate','lime','cloth','glass','beam','iron','cord','curl','hemp',
 'copper','bark','chip','mica','onion','garlic','wool','moss','hair','hazelnut',
 'chestnut','water','apple','quince','rye','squash','bean','wood','thyme','berry',
 'cream','porcini','coffee','rind','ash','bread','ceramic','wire','salt','wax']
// A material may take more than one sort of cut.
export const use=[[7,8,9,37,5],[1,10,12,13,36],[4,13,14,15,23],[3,16,17,18,28],[10,19,20,36,25]]
export const joint=[-1,-1,-1,-1,0,-1,0,-1,-1,-1,1,-1,-1,3,3,-1,2,4,1,0,-1,-1,-1,2,-1,4,3,1]
const stages=[1,1,1,1,2,2,2,3,3,3,4,4,4,4,4,4,4,4,5,5,5,5,4,3,4,6,7,7]
const stock=[6,1,38,27,8,5,0,1,2,5,1,27,2,11,3,16,13,19,1,0,24,33,15,14,1,10,9,36]
export function imprint(w,k,x,more=false){
 if(!Number.isInteger(k)||k<0||k>9||!Number.isFinite(x))return false
 const n=span(x,4094)+1
 if(more&&w.form[k]>=n||!more&&k!==7&&w.form[k])return false
 w.form[k]=n;return true
}
const like={bilberry:'berry',rosehip:'berry',mint:'thyme',sage:'thyme',chanterelle:'porcini',drycap:'porcini'}
export function drop(w,key,at=0,n=1){
 const k=typeof key==='number'?key:cut.indexOf(Object.hasOwn(like,key)?like[key]:key)
 if(!Number.isInteger(k)||k<0||k>39||!Number.isFinite(n)||n<1)return false
 const first=!w.count[k]
 w.count[k]=min(15,w.count[k]+floor(n))
 w.place[k]=span(at,63)
 if(first){
  w.seen[k]=w.day
  const slot=w.first.indexOf(0)
  if(slot>=0)w.first[slot]=k+1+64*w.place[k]
 }
 if(w.want&&!w.try&&use[joint[w.want-1]]?.includes(k))w.src=k+1
 return true
}
export function fit(w,i){
 return w.piece[i]||stock[i]+1
}
export function setting(w,i){
 return w.form[i]||1+grit(i,w.mark[0],408)%4094
}
export function trim(w,i){
 return w.want===i+1?(w.try?2:1):w.piece[i]===41?3:0
}
export function press(w,i,kind){
 if(kind===0){
  if(!i){
   if(w.seal===2||w.fill){w.fill=0;w.seal=0;w.streak=0;drop(w,2,1)}
   else{w.fill=1;w.seal=1}
  }else w.choice=(w.choice+1)%4
 }else if(kind===1){
  if(!i){w.fill=w.seal=w.streak=0;drop(w,2,1)}
  else w.choice=0
 }else if(kind===2){
  if(!i){w.fill=1;w.seal=w.seal===2?2:1}
  else w.choice=1
 }
}
export function note(w,key,p={}){
 const f=/^F\./.test(p.id||p.room)||Object.values(p).includes('faggio'),site=f?2:1
 switch(key){
 case 'built':{
  const k=p.kind||p.do||'',m=p.material
  w.works=min(4095,w.works+1)
  if(f)w.side=min(63,w.side+1)
  if(k==='wall'||/lime|slate|glass/.test(m)||/skin|roof|mend|row|leaf|open|close|flue|lime|pane/.test(k)){
   w.stone=min(4095,w.stone+1);drop(w,k==='lime'?2:1,site,2)
   if(k==='lime'||m==='lime')w.trim=1
  }
  if(/larch|beam|wood/.test(m)||/ring|frame|prop|beam|floor|way|board|level|join/.test(k)){
   w.boards=min(4095,w.boards+1);drop(w,0,site,2);drop(w,8,site)
  }
  if(k==='water'||k==='drain')w.draw=min(4095,w.draw+1)
  drop(w,m||'chip',site)
  break
 }
 case 'heated':w.bank=2;drop(w,34,site);drop(w,27,site,2);break
 case 'watered':
  drop(w,21,3)
  if(!p.id||p.id==='old-tap'){w.draw=min(4095,w.draw+1);drop(w,10,3)}
  break
 case 'picked':drop(w,p.key,3,p.n??1);break
 case 'cooked':
  w.meals=min(262143,w.meals+1)
  for(const k of Array.isArray(p.items)?p.items:[]){drop(w,k,4);if(k==='cream')drop(w,33,4)}
  drop(w,p.key,4);drop(w,36,4);break
 case 'served':case 'tasted':drop(w,35,4);if(key==='served')w.share=min(4095,w.share+1);break
 case 'welcomed':case 'joined':w.share=min(4095,w.share+1);drop(w,key==='joined'?16:9,site);break
 case 'stirred':drop(w,p.kind,4);break
 case 'swept':w.sweep=1;drop(w,17,site);drop(w,18,site);break
 case 'split':w.cuts=min(4095,w.cuts+1);drop(w,11,site);drop(w,27,site);break
 case 'laid':w.noise=min(63,w.noise+1);drop(w,p.key,site);break
 default:return false
 }
 return true
}
export function marks(w,x){
 const m=w.mark,n=w.day
 function set(i,ok){if(ok&&!m[i])m[i]=n}
 set(1,(w.sweep||w.works||w.cuts||w.heat>=2)&&x.cover)
 set(2,w.boards>=2||w.cuts>=3||w.works>=4)
 set(3,w.stone>=3||x.dry&&w.stone>0)
 set(4,w.heat>=3)
 set(5,w.meals>=12)
 set(6,w.draw>0||x.flow)
 set(7,w.works>=8||w.cuts>=5&&w.share>=3)
 set(8,m[4]&&w.cold>=6&&(x.fitted||w.side>=4))
 set(9,w.flare&&w.thaw>w.flare)
 for(let i=0;i<28;i++){
  if(!m[stages[i]]||w.since[i])continue
  const type=joint[i],keys=type<0?[stock[i]]:use[type]
  const k=keys.find(v=>w.count[v]>0)??stock[i]
  w.piece[i]=k+1;w.since[i]=n
 }
}
function settle(w){
 if(!w.mark[2])return
 const n=w.day
 if(w.want){
  if(!w.try&&w.src){w.try=w.src;w.src=0;return}
  if(!w.try&&n-w.start<8)return
  const i=w.want-1,v=w.try||41
  w.piece[i]=v;w.since[i]=n;w.until[i]=n+(v===41?32:24+grit(i,n,6)%25)
  w.want=w.src=w.try=0;w.next=n+4;return
 }
 if(n<w.next)return
 const choices=[]
 for(let i=0;i<28;i++)if(joint[i]>=0&&w.since[i]&&w.until[i]<=n)choices.push(i)
 if(!choices.length)return
 const i=w.order?choices[grit(w.order,n,w.works)%choices.length]:4
 w.want=i+1;w.start=n;w.order=min(4095,w.order+1)
}
function line(a,v,n){
 if(n%4===0){for(let i=159;i>128;i--)a[i]=a[i-1];a[128]=a[127]}
 for(let i=127;i>0;i--)a[i]=a[i-1]
 a[0]=v
}
export function night(w,x){
 const n=w.day++,s=w.season
 if(w.bank||x.fire)w.heat=min(262143,w.heat+1)
 if(s===1&&w.mark[4])w.cold=min(4095,w.cold+1)
 if(s===1&&x.season!==1){
  w.thaw=w.day
  if(w.seal===2)w.cured=0
  if(!w.cured)w.wet=min(60,38+w.streak*4)
 }
 w.season=x.season
 const lit=!!(w.lit||x.lit),fire=max(w.bank,x.fire||0)
 const v=[fire===2?1:fire?.65:0,x.dry?1:x.cover?.62:.1,x.shut?1:.14,max(0,1-.16*w.noise),lit?1:.19]
 for(let i=0;i<5;i++)w.avg[i]=round(w.avg[i]+(v[i]*4095-w.avg[i])/8)
 line(w.row,s+4*fire+12*Number(!!x.rain)+24*Number(lit),n)
 line(w.eve,(x.floor||0)+4*Number(!!w.sweep)+8*Number(!!w.seal)+16*Number(!!w.fill)+32*Number(w.noise>=3),n)
 if(w.fill){w.streak=min(4,w.streak+1);w.seal=w.streak===4?2:0}
 else if(w.seal!==2){w.streak=w.seal=0}
 w.fill=0
 if(w.wet){
  if(w.trim||w.seal===2)w.wet=min(60,w.wet+4)
  else if(w.mark[4]&&x.season!==1){
   w.wet=x.season===3?0:max(0,w.wet-7)
   if(!w.wet)w.cured=1
  }
 }
 if(w.flare===n){
  w.gap[0]=3;w.turn[0]=11;w.loose[0]=0;w.tilt[0]=0
 }
 if(w.stool&&w.choice===1&&w.side&&fire)w.out=1
 else if(w.choice===2)w.out=2
 else if(w.choice!==1)w.out=0
 w.ford=w.cross?0:min(w.ford+1,4);w.cross=0
 for(let i=0;i<2;i++){
  if(w.gap[i]>=70&&w.mark[4])w.loose[i]=3
  if(w.gap[i]<70&&w.tilt[i]){w.gap[i]=w.turn[i]=w.tilt[i]=0}
  w.done[i]=0
 }
 marks(w,x);settle(w)
 w.stock.fill(0)
 w.bank=w.lit=w.noise=w.trim=w.hand=w.strike=w.ticks=w.rowAt=w.film=0
 return w
}
