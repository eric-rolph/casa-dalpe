import * as T from 'three'
import {bed,chanceOf} from './alpina.js'
import {matter} from './wildModels.js'

// The small trees of the trail. Each spot keeps its species, its place and
// every branch all year. Only what hangs on the wood changes with the season.
// The wood itself goes into the bark of the forest, see landscape.js.
const {sin,cos,PI,abs,max,min,pow,hypot,sqrt,floor,atan2}=Math,TAU=PI*2
export const standing={1:'cherry',4:'hazel',5:'hawthorn',7:'apple',8:'blackthorn',10:'rowan',11:'elder',13:'brigantina'}

// stems, height, girth at the foot, how far a stem leans, how crooked it grows,
// where the first arms leave it, how many, how long, how steep, how they bend,
// twigs on an arm, their length, and the bark: 0 furrowed, 1 scaly, 2 smooth.
const habits={
 // Wild cherry, Prunus avium: one clean trunk with tiers of rising arms.
 cherry:{stems:1,H:3.9,r:.074,lean:.03,crook:.03,from:.36,arms:11,reach:1.35,rise:.62,curl:.35,sub:2,twigs:6,twig:.25,rind:2,tint:[0xb39f92,3.4]},
 // Hazel, Corylus avellana: a stool of straight rods.
 hazel:{stems:7,H:3,r:.028,lean:.27,crook:.02,from:.36,arms:4,reach:.78,rise:.7,curl:-.35,sub:1,twigs:4,twig:.2,rind:2,tint:[0xc9ab86,3.15]},
 // Hawthorn, Crataegus monogyna: dense, thorny, wider than its stem allows.
 hawthorn:{stems:2,H:2.7,r:.05,lean:.13,crook:.07,from:.3,arms:8,reach:1,rise:.5,curl:.1,sub:2,twigs:5,twig:.17,rind:1,tint:[0xb8ae9f,4],thorn:.017},
 // Wild apple, Malus sylvestris: short trunk, broad crooked crown.
 apple:{stems:1,H:2.9,r:.088,lean:.07,crook:.075,from:.34,arms:9,reach:1.32,rise:.42,curl:.3,sub:3,twigs:5,twig:.19,rind:1,tint:[0xc0b3a2,3.7]},
 // Blackthorn, Prunus spinosa: a low black thicket with its spurs at right angles.
 blackthorn:{stems:6,H:2.05,r:.024,lean:.25,crook:.05,from:.22,arms:6,reach:.62,rise:.45,curl:.05,sub:1,twigs:4,twig:.13,rind:1,tint:[0x6a605b,3.4],thorn:.03},
 // Rowan, Sorbus aucuparia: slim, silver, all arms reach up.
 rowan:{stems:1,H:4.3,r:.062,lean:.04,crook:.025,from:.36,arms:12,reach:1.1,rise:.92,curl:.25,sub:2,twigs:4,twig:.16,rind:2,tint:[0xd8d2c4,3.78]},
 // Elder, Sambucus nigra: corky arching stems with few, thick twigs.
 elder:{stems:4,H:2.85,r:.043,lean:.3,crook:.05,from:.34,arms:4,reach:.88,rise:.85,curl:-.55,sub:1,twigs:3,twig:.18,rind:0,tint:[0xd8c4a6,3.26]},
 // Briançon plum, Prunus brigantina: only grows between Val Susa and Val Maira
 // and over the crest in France. Several stems, a round low crown.
 brigantina:{stems:3,H:2.6,r:.05,lean:.17,crook:.06,from:.3,arms:7,reach:.98,rise:.55,curl:.2,sub:1,twigs:5,twig:.17,rind:1,tint:[0xa99a8c,3.9]}
}
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
// A point on a line of points, evenly from its foot to its tip.
const on=(list,t)=>{const f=min(.9999,max(0,t))*(list.length-1),k=floor(f);return lerp(list[k],list[k+1],f-k)}

// Where the bough that hangs over the gathering spot ends.
function lowEnd(foot,site,ground){
 const D=hypot(site[0]-foot[0],site[1]-foot[1]),k=(D-.34)/D
 return [foot[0]+(site[0]-foot[0])*k,ground(site[0],site[1])+.31,foot[1]+(site[1]-foot[1])*k]
}
// All the wood of one spot. foot and site are [x,z], ground gives a height.
export function timber(index,foot,site,ground){
 const kind=standing[index],K=habits[kind],r=chanceOf(900+index*37),y0=ground(foot[0],foot[1]),toward=atan2(site[1]-foot[1],site[0]-foot[0])
 const limbs=[],twigs=[],thorns=[]
 const facing=a=>cos(a-toward)
 // A twig: where it starts, which way it runs, how long, and how steep.
 function twig(at,yaw,rise,L,w){
  const end=[at[0]+cos(yaw)*cos(rise)*L,at[1]+sin(rise)*L,at[2]+sin(yaw)*cos(rise)*L];twigs.push({at,end,yaw,rise,L,w})
  if(K.thorn)for(let k=0;k<2;k++){const p=lerp(at,end,r(.15,.85)),a=yaw+(k?1:-1)*r(1.1,1.6),l=K.thorn*r(.7,1.2);thorns.push([p,[p[0]+cos(a)*l,p[1]+l*.3,p[2]+sin(a)*l]])}
 }
 function arm(from,below,yaw,L,r0,depth){
  const rise=K.rise*r(.75,1.25)*(depth?.7:1),pts=[below,from];let q=from
  const n=depth?3:4
  for(let k=1;k<=n;k++){const e=rise+K.curl*k/n+r(-.16,.16),a=yaw+r(-1,1)*K.crook*5.5;q=[q[0]+cos(a)*cos(e)*L/n,q[1]+sin(e)*L/n,q[2]+sin(a)*cos(e)*L/n];pts.push(q)}
  limbs.push({pts,r0,r1:.0035,sides:depth?5:7,steps:depth?4:7})
  const inner=1/(pts.length-1)
  if(!depth)for(let k=0;k<K.sub;k++){
   const t=inner+(1-inner)*(.24+.52*(k+r(0,.6))/K.sub),s=k%2?1:-1,at=on(pts,t);arm(at,on(pts,t-.07),yaw+s*r(.55,1.05),L*r(.42,.62),r0*.46*(1.2-t),1)
  }
  const m=depth?max(2,K.twigs-1):K.twigs
  for(let k=0;k<m;k++){const t=inner+(1-inner)*(.3+.66*(k+.5)/m),s=k%2?1:-1;twig(on(pts,t),yaw+s*r(.5,1.15),r(-.1,.75),K.twig*r(.7,1.25),.0034)}
  twig(q,yaw+r(-.3,.3),rise+K.curl*.8,K.twig*r(.8,1.2),.0032)
 }
 for(let s=0;s<K.stems;s++){
  const many=K.stems>1,yaw=many?toward+PI+(s+r(-.3,.3))*TAU/K.stems:toward+PI+r(-1,1),H=K.H*(many?r(.74,1.04):1),near=many&&facing(yaw)>.3,lean=K.lean*H*(near?.45:r(.75,1.2)),r0=K.r*(many?r(.75,1.15):1),off=many?r(.03,.05)+.0045*K.stems:0
  const pts=[],n=6
  for(let k=0;k<=n;k++){const t=k/n,d=off+lean*pow(t,1.35),b=(k&&k<n?r(-1,1):0)*K.crook*H*(1-.4*t);pts.push([foot[0]+cos(yaw)*d-sin(yaw)*b,y0+(k?H*pow(t,K.curl<0?.88:1):-.28),foot[1]+sin(yaw)*d+cos(yaw)*b])}
  limbs.push({pts,r0:r0*1.24,r1:.005,sides:many?9:16,steps:many?14:26,stem:true})
  const wide=t=>.005+(r0*1.24-.005)*pow(1-t,1.22),turn=r(0,TAU)
  for(let j=0;j<K.arms;j++){
   const u=(j+r(.2,.8))/K.arms,t=K.from+(1-K.from)*.97*pow(u,.9),at=on(pts,t);let a=turn+j*2.39996+r(-.3,.3);if(many)a=yaw+(a-yaw)%PI*.8
   const L=K.reach*(1-.66*pow(u,1.25))*r(.82,1.15)
   // Whoever gathers here stands on this side. The low arms leave him room.
   arm(at,on(pts,t-.045),a,facing(a)>.15&&at[1]-y0<1.45?L*.4:L,max(.006,wide(t)*.62),0)
  }
  twig(pts[n],yaw,1.2,K.twig*1.3,.004)
 }
 // One bough bends down over the gathering spot. Fruit within reach hangs on it.
 const main=limbs.find(l=>l.stem),low=lowEnd(foot,site,ground),start=on(main.pts,min(.4,.62/K.H)),side=.09*(index%2?1:-1)
 const bow=(t,h)=>[start[0]+(low[0]-start[0])*t-sin(toward)*side*sin(PI*t),start[1]+(low[1]-start[1])*t+h,start[2]+(low[2]-start[2])*t+cos(toward)*side*sin(PI*t)]
 const boughs=[on(main.pts,min(.4,.62/K.H)-.05),start,bow(.34,.09),bow(.7,.07),low];limbs.push({pts:boughs,r0:max(.011,K.r*(K.stems>1?.5:.36)),r1:.0065,sides:8,steps:10})
 for(let k=0;k<6;k++)twig(on(boughs,.42+.55*(k+.5)/6),toward+(k%2?1:-1)*r(.7,1.4),r(.2,1),K.twig*r(.6,.9),.003)
 return {kind,limbs,twigs,thorns,bough:boughs,foot,tint:K.tint,rind:K.rind,seed:index}
}

// ── What the trees wear ─────────────────────────────────────────────────
// A leaf is folded along its midrib. Two widths, a third of the way up and two
// thirds, make the outline. The smallest have one.
const outline={cherry:[.92,.8],hazel:[1,.98],hawthorn:[.62,1],apple:[1,.78],blackthorn:[1],plum:[1,.86],leaflet:[1],lobe:[1,.8]}
// What hangs within reach is seen from close by and gets a round outline.
const rounded={cherry:[.52,.94,1,.68],hazel:[.7,1,1,.62],hawthorn:[.5,1,.72],apple:[.6,1,.94,.58],blackthorn:[.6,1,.78],plum:[.56,.97,.98,.62],leaflet:[.95,.74],lobe:[.74,1,.62]}
const paces={1:[.5,.5],2:[.4,.33,.27],3:[.2,.29,.27,.24],4:[.13,.22,.24,.22,.19]}
// Length and half width of a leaf, how many on a twig, and its colours in
// autumn, spring and summer. A tree that blossoms before its leaves has few.
const leaves={
 cherry:{shape:'cherry',L:.092,W:.021,n:[5,3,7],hues:[[0xc23c22,0xd8662a,0xa92c1c,0xe0922f],0,[0x8a7440,0x9c8d49,0x8fa54c],[0x4c7a31,0x5c8a3a,0x426d2b]],droop:.9},
 hazel:{shape:'hazel',L:.088,W:.034,n:[4,4,5],hues:[[0xd3a52f,0xc08a28,0xb9a13c,0xa06a26],0,[0x9dbb4c,0x8fb045,0xaac65b],[0x55813a,0x64903f,0x4a7433]],droop:.6},
 hawthorn:{shape:'hawthorn',L:.043,W:.017,n:[7,6,8],hues:[[0xc07a30,0xd09c38,0xa4552a,0xb39d44],0,[0x86a83f,0x94b54a,0x779b38],[0x48702d,0x567f35,0x3f6529]],droop:.35},
 apple:{shape:'apple',L:.064,W:.0195,n:[5,5,8],hues:[[0xc9a337,0xb3862e,0xa6993f,0xb96c2a],0,[0x93b252,0x86a848,0xa2bd63],[0x517c37,0x618c42,0x466f30]],droop:.45},
 blackthorn:{shape:'blackthorn',L:.036,W:.0085,n:[9,0,11],hues:[[0xc2a33c,0xb08f34,0x95963f,0xcdb655],0,[0x93ad4a],[0x46692f,0x527636,0x3e5f2a]],droop:.25},
 brigantina:{shape:'plum',L:.06,W:.021,n:[5,2,7],hues:[[0xd9a930,0xc98a2b,0xe0b944,0xb96a2a],0,[0x97b34c,0x8aa944,0xa7bf5a],[0x4f7f34,0x5f8f3e,0x44712e]],droop:.45},
 rowan:{pairs:6,L:.047,W:.0085,stalk:.15,n:[1.5,1.6,2],hues:[[0xc4482a,0xd8762d,0xb0381f,0xdba23a],0,[0x8fae4c,0x9dba58,0x83a344],[0x4e7a3a,0x5c8843,0x446e33]],droop:.95},
 elder:{pairs:3,L:.088,W:.0205,stalk:.17,n:[2,2,3],hues:[[0xb5a944,0xc2b050,0x8f9a40,0x9b8a3a],0,[0x7fa644,0x8db04e,0x739b3c],[0x4a7834,0x57863d,0x40692d]],droop:.9}
}
function clothe(b,flex,tree,season){
 const {kind,twigs,seed}=tree,r=chanceOf(4100+seed*53+season*11),F=leaves[kind],tones=F.hues[season]||[],much=season===1?0:F.n[season?season-1:0]
 // Everything hangs from its foot. The free end moves with the wind.
 const loose=(fn,k)=>{const from=b.p.length/3;fn();const n=b.p.length/3;for(let i=from;i<n;i++)flex.push(k*min(1,(i-from+1)/(n-from)))}
 const blade=(at,yaw,rise,bend,L,W,shape,roll,tone,f)=>{
  const w=(near?rounded:outline)[shape],ca=cos(yaw),sa=sin(yaw),rows=w.length,cr=cos(roll),sr=sin(roll),col=tone,start=b.put(at[0],at[1],at[2],col,.74*f);let q=at,l0,c0,r0
  const step=paces[rows]
  for(let j=0;j<rows;j++){
   const e=rise-bend*(j+.6)/(rows+1),cx=ca*cos(e),cy=sin(e),cz=sa*cos(e),nx=-ca*sin(e),ny=cos(e),nz=-sa*sin(e),Sx=-sa*cr+nx*sr,Sy=ny*sr,Sz=ca*cr+nz*sr,Nx=nx*cr+sa*sr,Ny=ny*cr,Nz=nz*cr-ca*sr,d=W*w[j],h=d*.34
   q=[q[0]+cx*L*step[j],q[1]+cy*L*step[j],q[2]+cz*L*step[j]]
   const l=b.put(q[0]-Sx*d+Nx*h,q[1]-Sy*d+Ny*h,q[2]-Sz*d+Nz*h,col,(.84+.12*j)*f),c=b.put(q[0],q[1],q[2],col,(1.08+.1*j)*f),r=b.put(q[0]+Sx*d+Nx*h,q[1]+Sy*d+Ny*h,q[2]+Sz*d+Nz*h,col,(.9+.12*j)*f)
   if(!j){b.tri(start,c,l);b.tri(start,r,c)}else{b.tri(l0,c,l);b.tri(l0,c0,c);b.tri(c0,r,c);b.tri(c0,r0,r)}
   l0=l;c0=c;r0=r
  }
  const e=rise-bend,t=b.put(q[0]+ca*cos(e)*L*step[rows],q[1]+sin(e)*L*step[rows],q[2]+sa*cos(e)*L*step[rows],col,1.1*f);b.tri(l0,c0,t);b.tri(c0,r0,t)
 }
 const dye=()=>tones[floor(r(0,tones.length))]
 const single=(at,yaw,rise,k=1)=>loose(()=>blade(at,yaw,rise,F.droop*r(.6,1.5),F.L*k,F.W*k*r(.9,1.1),F.shape,r(-.6,.6),dye(),lit*r(.9,1.1)),.012)
 // A feathered leaf hangs from its stalk with all its leaflets in one plane.
 const feather=(at,yaw,rise,k=1)=>loose(()=>{
  const S=F.stalk*k,path=[at],tone=dye(),sag=F.droop*r(.7,1.4),shape=kind==='elder'?'lobe':'leaflet';let q=at
  for(let j=1;j<=3;j++){const e=rise-sag*j/3;q=[q[0]+cos(yaw)*cos(e)*S/3,q[1]+sin(e)*S/3,q[2]+sin(yaw)*cos(e)*S/3];path.push(q)}
  b.stalk([path[0],path[2],path[3]],.0013,.0005,season?0x86984e:0x9a5a3a,3)
  for(let j=0;j<F.pairs;j++){const t=.3+.66*j/F.pairs,e=rise-sag*t,k1=k*(1.05-.25*t)*r(.9,1.08);for(const s of [-1,1])blade(on(path,t),yaw+s*1.2,e*.35+.06,.5,F.L*k1,F.W*k1,shape,s*e*.3,tone,lit*r(.92,1.08))}
  blade(q,yaw,rise-sag,.5,F.L*k,F.W*k,shape,0,tone,lit)
 },.016)
 let lit=1,near=false
 const root=tree.limbs.find(l=>l.stem).pts[0][1]+.28
 // Five petals round a coloured heart, cupped to the light. Seen as a cloud of
 // hundreds, small ones need only one face each.
 const flower=(c,R,white,heart,up=[0,1,0],small=R<.0105)=>{
  b.at(c,up,r(0,TAU),1);const m=b.put(0,0,0,heart,.9)
  for(let j=0;j<5;j++){const a=TAU*j/5,f=r(.94,1.06),w=R*(small?.36:.42),d=small?1:.58,x=cos(a)*R,z=sin(a)*R,i1=b.put(x*d-sin(a)*w,R*.24,z*d+cos(a)*w,white,f),i2=b.put(x*d+sin(a)*w,R*.24,z*d-cos(a)*w,white,f*.95);b.tri(m,i1,i2);if(!small)b.tri(i1,b.put(x,R*.3,z,white,f*1.04),i2)}
  b.at()
 }
 const away=yaw=>{const a=yaw+r(-1.6,1.6);return [cos(a)*r(.3,.9),1,sin(a)*r(.3,.9)]}
 const hang=(at,to,w,tone)=>b.stalk([at,to],w,w*.8,tone,3)
 const berry=(at,R,h,tone,n=6,m=4)=>b.bead(at,R,h,tone,n,m)
 b.at()
 twigs.forEach((t,i)=>{
  const node=u=>lerp(t.at,t.end,u),side=k=>t.yaw+(k%2?1:-1)*r(.5,1.2),turn=(i*7+seed)%10
  lit=r(.84,1.12);near=t.at[1]-root<1.75
  const m=floor(much+r())
  for(let k=0;k<m;k++){const u=.16+.84*(k+.6)/m,last=k===m-1,small=season===2?.62:1;(F.pairs?feather:single)(node(min(1,u)),last?t.yaw+r(-.3,.3):side(k),last?t.rise*.5+.2:r(-.05,.75),r(.78,1.14)*small)}
  if(kind==='cherry'){
   // White umbels of the wild cherry in front of its first bronze leaves.
   if(season===2)for(let c=0;c<2;c++){const o=node(.42+.46*c);for(let k=0;k<4;k++)loose(()=>{const a=t.yaw+k*1.6+c+r(-.3,.3),e=[o[0]+cos(a)*.026,o[1]+r(-.022,.016),o[2]+sin(a)*.026];hang(o,e,.0007,0x8a9a4c);flower(e,.0155,k%3?0xfffaf2:0xf8efe9,0xd9d77a,away(a))},.01)}
   if(season===3&&turn<4)loose(()=>{const o=node(.62),a0=t.yaw+r(-1,1);for(let k=0;k<(turn<2?2:3);k++){const a=a0+k*2.1,e=[o[0]+cos(a)*.017,o[1]-r(.034,.047),o[2]+sin(a)*.017];hang(o,e,.0007,0x8a9a48);berry([e[0],e[1]-.0075,e[2]],.0084,.0082,k%2?0xb01722:0x8e0f1e)}},.012)
  }else if(kind==='hazel'){
   // Catkins hang ready all winter, short and stiff in autumn.
   if(season===1||season===0&&turn<3)for(let c=0;c<2;c++)loose(()=>{const o=node(.45+.45*c),L=season?r(.034,.056):.017;for(let k=0;k<(turn%2?2:3);k++){const a=t.yaw+k*2.1+c,p=[o[0]+cos(a)*.009*(k+1),o[1]-.004,o[2]+sin(a)*.009*(k+1)],e=[p[0]+cos(a)*.004,p[1]-L,p[2]+sin(a)*.004];b.stalk([p,lerp(p,e,.12),lerp(p,e,.85),e],.0028,.0016,season?0xb09a4c:0x8f8a4a,5)}},.02)
   if((season===0||season===3)&&turn<3)loose(()=>{const o=node(.8),n=turn?2:3;for(let k=0;k<n;k++){const a=t.yaw+k*TAU/n,c=[o[0]+cos(a)*.012,o[1]-.016,o[2]+sin(a)*.012];berry(c,.0078,.0092,season?0xb5c077:0xa8652c,7,4);for(let j=0;j<4;j++)b.leaf({at:[c[0],c[1]+.006,c[2]],yaw:a+j*TAU/4,rise:-.5,bend:.9,L:.021,W:.0075,rows:3,cols:2,fold:.3,shape:u=>[.5,1,.7,.12][Math.round(u*3)],color:season?0x9ab255:0xa59a4c})}},.012)
  }else if(kind==='hawthorn'){
   if(season===2)loose(()=>{const o=node(.8);for(let k=0;k<8;k++){const a=k*2.4+i,d=.0072*sqrt(k)+.002,e=[o[0]+cos(a)*d*1.5,o[1]+.021+r(-.003,.003),o[2]+sin(a)*d*1.5];hang(o,e,.0005,0x91a657);flower(e,.0082,0xfffdf6,0xd48f88,[cos(a)*.4,1,sin(a)*.4])}},.008)
   if(season===0&&turn<6||season===1&&turn<2)loose(()=>{const o=node(.7),n=season?2:turn%2?3:5;for(let k=0;k<n;k++){const a=k*2.4+i,e=[o[0]+cos(a)*.013,o[1]-.012-.004*(k%3),o[2]+sin(a)*.013];hang(o,e,.0006,0x7c6a3a);berry([e[0],e[1]-.004,e[2]],.0054,.0062,season?0x7d1a18:k%2?0xc4261d:0xa81d1b,5,3)}},.01)
  }else if(kind==='apple'){
   if(season===2&&turn<8)for(let c=0;c<2;c++)loose(()=>{const o=node(.5+.42*c);for(let k=0;k<4;k++){const a=k*1.6+i+c,e=[o[0]+cos(a)*.021,o[1]+r(.012,.025),o[2]+sin(a)*.021];hang(o,e,.0008,0x9aad62);k<3?flower(e,.0185,k%2?0xfff4f2:0xf7d9dc,0xe6cf6a,[cos(a)*.6,1,sin(a)*.6]):berry(e,.0048,.0058,0xe28a9c,6,4)}},.009)
   const some=season===3?turn<2:season===0?turn<3:season===1&&turn<1
   if(some&&i%2===0)loose(()=>{const o=node(.7),e=[o[0]+r(-.006,.006),o[1]-.02,o[2]+r(-.006,.006)],R=season===3?.0125:r(.0155,.0185)*(season===1?.88:1);hang(o,e,.0012,0x6b5530);b.bead([e[0],e[1]-R*.86,e[2]],R,R*.92,[0xc2b04a,0x94692f,0,0x9bb252][season],10,7);if(!season)b.bead([e[0]+R*.16,e[1]-R*.84,e[2]+R*.1],R*.93,R*.86,0xbf5a34,10,7)},.014)
  }else if(kind==='blackthorn'){
   // Snow of small flowers on the naked black wood.
   if(season===2)for(let k=0;k<9;k++)loose(()=>{const o=node(.08+.9*k/9),a=k*2.4+i;flower([o[0]+cos(a)*.0065,o[1]+.005,o[2]+sin(a)*.0065],.0098,k%4?0xfffefa:0xf4f3e6,0xe3cf74,[cos(a)*.9,.8,sin(a)*.9])},.004)
   if(season===0&&turn<7||season===3&&turn<4)loose(()=>{for(let k=0;k<(turn%2?1:2);k++){const o=node(.4+.42*k),a=t.yaw+(k?1:-1)*1.3,e=[o[0]+cos(a)*.008,o[1]-.003,o[2]+sin(a)*.008];hang(o,e,.0008,0x5b4a34);berry([e[0]+cos(a)*.005,e[1]-.0055,e[2]+sin(a)*.005],.0068,.0074,season?0x7d9050:k%2?0x3f4a70:0x54608c,6,4)}},.006)
  }else if(kind==='brigantina'){
   if(season===2)for(let c=0;c<2;c++)loose(()=>{const o=node(.4+.45*c);for(let k=0;k<3;k++){const a=k*1.6+i+c,e=[o[0]+cos(a)*.014,o[1]+r(.004,.016),o[2]+sin(a)*.014];hang(o,e,.0006,0x92a552);flower(e,.0125,0xffffff,0xe3d06a,[cos(a)*.7,1,sin(a)*.7])}},.008)
   if(season===3&&turn<5||season===0&&turn<1)loose(()=>{const o=node(.66),n=season?turn%3+1:1;for(let k=0;k<n;k++){const a=k*2.2+i,e=[o[0]+cos(a)*.013*(n>1),o[1]-.011-.002*k,o[2]+sin(a)*.013*(n>1)];hang(o,e,.0009,0x7c7a3a);berry([e[0],e[1]-.0115,e[2]],.0125,.013,season?k%2?0xf0c22e:0xe9b52a:0xc58a26,9,6)}},.01)
  }else if(kind==='rowan'){
   const full=season===2?turn<5:season===3?turn<4:season===0?turn<5:turn<3
   if(full)loose(()=>{
    // Flat cream plates in June, heavy domes of scarlet from August to snow.
    const o=node(.92),n=season===2?22:season===1?9:15,up=season===2?1:-1,tone=season===3?[0xd98a35,0xc7a23f]:season===1?[0xb3261b,0x941d18]:[0xdc3a1c,0xc42a18]
    const hub=[o[0]+cos(t.yaw)*.02,o[1]+up*.012,o[2]+sin(t.yaw)*.02];b.stalk([o,hub],.0016,.0012,season===2?0x9aa85c:0x8c4a2c,4)
    for(let k=0;k<n;k++){const a=k*2.4,d=.0088*sqrt(k),e=[hub[0]+cos(a)*d,hub[1]+up*(.022-d*d*(season===2?1.5:5)),hub[2]+sin(a)*d];if(k%3===0)b.stalk([hub,e],.0007,.0005,season===2?0xa3b06a:0x8c4a2c,3)
     season===2?flower(e,.0062,0xfdf6df,0xe8d79a):berry(e,.0052,.005,tone[k%2],5,3)}
   },.015)
  }else if(kind==='elder'){
   if(season===2&&turn<4||season===0&&turn<4||season===3&&turn<2)loose(()=>{
    const o=node(.95),up=season===0?-1:1,n=season===2?34:18,red=season===2?0xa9b46a:season===3?0x8a9a4c:0x8e2f44
    const hub=[o[0]+cos(t.yaw)*.02,o[1]+up*.02,o[2]+sin(t.yaw)*.02];b.stalk([o,hub],.0024,.0018,red,4)
    for(let k=0;k<5;k++){const a=k*TAU/5,e=[hub[0]+cos(a)*.036,hub[1]+up*.03,hub[2]+sin(a)*.036];b.stalk([hub,e],.0011,.0007,red,3)}
    for(let k=0;k<n;k++){const a=k*2.4,d=.0112*sqrt(k),e=[hub[0]+cos(a)*d,hub[1]+up*(.034+r(-.003,.003))-(up<0?.12*d:0),hub[2]+sin(a)*d];season===2?flower(e,.0068,0xfdf5d8,0xeadb8f):berry(e,.0042,.0042,season?0x7f9650:k%4?0x1c1420:0x33203a,4,3)}
   },.017)
  }
 })
}
// One draw for all of them. The clothes of a season are made when it begins.
export function trailTrees(list,wind){
 const skin=matter({scale:190,grain:.18,bump:.0003,rough:.62,side:T.DoubleSide,glow:.62,frost:.85,wet:.6}),knit=skin.onBeforeCompile
 skin.onBeforeCompile=s=>{knit(s);s.uniforms.uWind=wind;s.vertexShader='attribute float flex;uniform float uWind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float w=position.x*.9+position.z*.7;transformed.x+=flex*(sin(uWind*1.38+w)+.4*sin(uWind*4.3+position.y*21.+w*9.));transformed.z+=flex*.8*sin(uWind*1.9+w*1.7);transformed.y+=flex*.45*sin(uWind*3.1+position.x*17.);}')}
 skin.customProgramCacheKey=()=>'alpe/trail trees'
 const bare=()=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3))
 const mesh=new T.Mesh(bare(),skin);mesh.name='Trail trees Canopy';mesh.castShadow=mesh.receiveShadow=true;mesh.userData.soft=true;mesh.visible=false
 let now=-1
 return {mesh,season(k){
  if(k===now)return;now=k
  const b=bed(),flex=[];for(const tree of list)clothe(b,flex,tree,k)
  mesh.geometry.dispose();mesh.visible=b.triangles>0;if(!mesh.visible)return
  const g=b.geometry();g.setAttribute('flex',new T.Float32BufferAttribute(flex,1));g.computeBoundingSphere();g.boundingSphere.radius+=.1;mesh.geometry=g
 }}
}
