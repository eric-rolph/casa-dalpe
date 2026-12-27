import {slopes} from './slabs.js'
import {wallHead} from './site.js'
import {HUE,SIZE,SKIN} from './day/stone.js'
import {log,nail,plank} from './day/wood.js'

// Everything of wood in the two cabins: poles, beams, floors, a ladder and a
// post, and the pile that all pieces are cut from. Here it is written where
// each one lies. What it looks like is the work of the carpenter (day/wood.js).
const {abs,cos,floor:floor_,hypot,max,min,round,sin,sqrt,PI}=Math,RAD=PI/180
// How much of the light a thing gives back, so that a room is as dark as it
// would be. Soot is black, a swept board is not.
export const TONE={schist:.18,mossy:.1,larch:.14,swept:.22,black:.035,iron:.06,soil:.075,moss:.07,cloth:.05,dry:.25,wet:.12}
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}

// ── A pile of triangles ──────────────────────────────────────────────
// Corners as lists of three numbers, each triangle with its own grey. Once it
// has been told what the next pieces are made of (skin), every corner also
// knows its place on that picture, and its grey gets the hue of the stuff.
export function pile(){
 const at=[],tone=[],turned=[],grain=[];let of=null
 // How brightly a corner gives back the light: a number, or three of them, or a
 // question that is put to every corner.
 const tri=(a,b,c,k)=>{at.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);if(typeof k==='function')tone.push(k(a),k(b),k(c));else tone.push(k,k,k);if(of)lie(a,b,c)}
 // Along the grain of a wood, or along the bed of a stone and up its edge.
 // What is cut across, or lies flat, takes the other picture.
 function lie(a,b,c,first=0){
  const [e,f,g]=across(a,b,c),l=hypot(e,f,g)||1,n=[e/l,f/l,g/l];let w=of.along,d=n[0]*w[0]+n[1]*w[1]+n[2]*w[2],layer=of.layer
  if(abs(d)>.75){layer=of.end??layer;w=abs(n[1])>.75?[1,0,0]:[0,1,0];if(abs(n[0]*w[0]+n[1]*w[1]+n[2]*w[2])>.75)w=[0,0,1];d=n[0]*w[0]+n[1]*w[1]+n[2]*w[2]}
  let v=[w[0]-d*n[0],w[1]-d*n[1],w[2]-d*n[2]];const m=hypot(...v)||1;v=v.map(k=>k/m);const u=[v[1]*n[2]-v[2]*n[1],v[2]*n[0]-v[0]*n[2],v[0]*n[1]-v[1]*n[0]],[U,V]=SIZE[layer],[x,y]=of.at
  for(const p of [a,b,c]){grain.push(at.length/3-3+3*first,x+(p[0]*u[0]+p[1]*u[1]+p[2]*u[2])/U*of.scale,y+(p[0]*v[0]+p[1]*v[1]+p[2]*v[2])/V*of.scale,layer,typeof of.grown==='function'?of.grown(p,n):of.grown||0)}
 }
 const across=(a,b,c)=>[(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])]
 // A flat piece from its first corner on, turned so that it looks along n.
 const flat=(pts,n,k)=>{
  let s=0;for(let i=1;i<pts.length-1;i++){const m=across(pts[0],pts[i],pts[i+1]);s+=m[0]*n[0]+m[1]*n[1]+m[2]*n[2]}
  for(let i=1;i<pts.length-1;i++)s<0?tri(pts[0],pts[i+1],pts[i],k):tri(pts[0],pts[i],pts[i+1],k)
 }
 // A closed body of eight corners: four below and the four above them.
 const body=(p,k)=>{
  const mid=[0,1,2].map(i=>p.reduce((n,q)=>n+q[i],0)/8)
  for(const f of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){const c=f.map(i=>p[i]),m=[0,1,2].map(i=>(c[0][i]+c[1][i]+c[2][i]+c[3][i])/4-mid[i]);flat(c,m,k)}
 }
 return {
  tri,flat,body,get count(){return tone.length},
  // What the following is made of: a picture out of SKIN, which way its grain
  // or its bed runs, where it is cut out of the board, the picture for ends,
  // and 0 as scale for what is smooth and has no picture.
  skin(layer,along=[0,1,0],at=[0,0],end,grown,scale=1){of=layer===null?null:{layer,along,at,end,grown,scale}},
  // Corners that the mason has cut (day/mason.js), with all that they know.
  take({p,m,c,g},list){for(const i of list){grain.push(tone.length-tone.length%3,g[4*i],g[4*i+1],g[4*i+2],g[4*i+3]);turned.push([3*tone.length,[m[4*i]/127,m[4*i+1]/127,m[4*i+2]/127]]);at.push(p[3*i],p[3*i+1],p[3*i+2]);tone.push([c[4*i]/65535,c[4*i+1]/65535,c[4*i+2]/65535])}},
  // For hills and leaves, which are round: every corner looks its own way and
  // may have its own grey.
  soft(p,n,k){if(of)lie(p[0],p[1],p[2],1);for(let i=0;i<3;i++){turned.push([3*tone.length,n[i]]);at.push(p[i][0],p[i][1],p[i][2]);tone.push(k.length?k[i]:k)}},
  box:(x0,y0,z0,x1,y1,z1,k)=>body([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],k),
  // A round pole with six sides. `up` says where one of its edges points.
  pole(a,b,r,k,up=[0,1,0]){
   const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...d),e=d.map(v=>v/l);if(abs(e[0]*up[0]+e[1]*up[1]+e[2]*up[2])>.999)up=[up[1],up[2],up[0]]
   const dot=up[0]*e[0]+up[1]*e[1]+up[2]*e[2],n=up.map((v,i)=>v-dot*e[i]),m=hypot(...n)
   const p=n.map(v=>v/m),q=[e[1]*p[2]-e[2]*p[1],e[2]*p[0]-e[0]*p[2],e[0]*p[1]-e[1]*p[0]]
   const ring=o=>Array.from({length:6},(_,i)=>{const c=cos(i*PI/3)*r,s=sin(i*PI/3)*r;return [o[0]+c*p[0]+s*q[0],o[1]+c*p[1]+s*q[1],o[2]+c*p[2]+s*q[2]]}),A=ring(a),B=ring(b)
   for(let i=0;i<6;i++){const j=(i+1)%6;tri(A[i],A[j],B[j],k);tri(A[i],B[j],B[i],k)}
   flat(A,e.map(v=>-v),k);flat(B,e,k)
  },
  // The numbers for the card: corners, the way each triangle looks, its grey.
  done(){
   const n=tone.length,position=new Float32Array(at),normal=new Float32Array(3*n),color=new Float32Array(3*n)
   for(let i=0;i<3*n;i+=9){
    const a=at[i],b=at[i+1],c=at[i+2],d=at[i+3]-a,e=at[i+4]-b,f=at[i+5]-c,g=at[i+6]-a,h=at[i+7]-b,j=at[i+8]-c,x=e*j-f*h,y=f*g-d*j,z=d*h-e*g,l=sqrt(x*x+y*y+z*z)||1
    for(let k=i;k<i+9;k+=3){normal[k]=x/l;normal[k+1]=y/l;normal[k+2]=z/l}
   }
   for(const [i,m] of turned)normal.set(m,i)
   for(let i=0;i<n;i++){const k=tone[i];if(typeof k==='number')color[3*i]=color[3*i+1]=color[3*i+2]=k;else color.set(k,3*i)}
   if(!grain.length)return {position,normal,color}
   const look=new Float32Array(4*n);for(let g=0,i=0;g<grain.length;g+=5,i++){const v=grain[g]+i%3,h=HUE[grain[g+3]],k=tone[v];look.set([grain[g+1],grain[g+2],grain[g+3],grain[g+4]],4*v);if(typeof k==='number')for(let q=0;q<3;q++)color[3*v+q]=k*h[q]}
   return {position,normal,color,grain:look}
  }
 }
}

// ── Under the slabs ──────────────────────────────────────────────────
// Poles from the ridge to the eave, a hand and a half apart and black with
// soot. They lie on the ridge beam and on one beam in the middle of each slope,
// and over the wall heads they are bedded in stone.
export const POLE=.035,BEAM=.085
export const under=2*POLE+.0045
// Where each pole begins at the eave, where it ends at the ridge, how thick.
export function poles(c){
 const r=dice(c.roof.skin.seed*53),q=(a,b)=>a+(b-a)*r(),[a,b,p,e]=c.box,along=c.ridge==='x',ends=along?[a,p]:[b,e],sides=slopes(c),list=[]
 for(const f of sides){
  const from=along?f.at(0,0,0)[0]:f.at(0,0,0)[2],inside=u=>ends.some((g,i)=>{const w=u+from,lo=i?g-c.wall:g;return w>lo-POLE&&w<lo+c.wall+POLE})
  for(let u=.06+f.side*.09;u<f.len-.05;u+=.3+q(-.025,.025))if(!inside(u))list.push({side:f.side,u,to:u+q(-.02,.02),r:POLE*q(.88,1)})
 }
 return {sides,list}
}
export function rafters(put,c){
 const [a,b,p,e]=c.box,K=TONE.black,{sides,list}=poles(c),n=c.roof.skin.seed*101
 for(const f of sides){
  const up=f.at(0,0,1).map((v,i)=>v-f.at(0,0,0)[i])
  // Out under the open eave no smoke has come, there they went silver.
  const out=(c.over.side-.02)/f.V,shade=(P,t)=>t<out?2.2:.85+.3*sin(t*9+P[0]*3+P[2]*2)
  for(const [i,{side,u,to,r}] of list.entries())if(side===f.side)log(put,f.at(u,.03,-POLE),f.at(to,f.V+.03,-POLE),r,{n:n+i,up,tone:K,layer:SKIN.black,bend:.02,sag:.004,taper:.16,step:.7,shade})
  const h=-2*POLE-.075;log(put,f.at(.02,f.V*.52,h),f.at(f.len-.02,f.V*.52,h),.075,{n:n+700+f.side,up,tone:K,layer:SKIN.black,square:.55,bend:.02,sag:.002,taper:.04,step:.5})
 }
 const f=sides[0],h=2*POLE/cos(c.pitch*RAD)+BEAM,at=u=>{const g=f.at(u,f.V,0);return [g[0],g[1]-h,g[2]]},m=[.01,...Array.from({length:3},(_,i)=>f.len*(i+1)/4),f.len-.01]
 // The ridge beam hangs as the ridge hangs, so it is drawn in four lengths.
 ridge(put,m.map(at),BEAM,K,n+900)
}
function ridge(put,pts,r,K,n){
 const x=abs(pts[1][0]-pts[0][0])>.5?0:2,at=v=>{const k=pts.findIndex((p,i)=>i&&(p[x]-v)*(pts[0][x]-pts[1][x])<=1e-9),i=k<1?pts.length-1:k,a=pts[i-1],b=pts[i];return a[1]+(b[1]-a[1])*(v-a[x])/(b[x]-a[x])},a=pts[0],b=pts.at(-1),line=v=>a[1]+(b[1]-a[1])*(v-a[x])/(b[x]-a[x])
 log({...put,tri:(A,B,C,k)=>put.tri(...[A,B,C].map(P=>{const Q=[...P];Q[1]+=at(P[x])-line(P[x]);return Q}),k)},a,b,r,{n,tone:K,layer:SKIN.black,square:.7,bend:.012,sag:0,taper:.02,step:.42})
}

// ── Floors ───────────────────────────────────────────────────────────
const THICK=.032
// The boards of an upper room run across its joists. Each is a piece of its
// own: where it begins and ends, and which one nobody has nailed down. There
// are two of those, one in each cabin. Whoever lays the floor and whoever lays
// the loose board both ask here, or a hole is left where they disagree.
const LOOSE=new Set(['up','hill'])
export function boards(c,name){
 const r=c.rooms[name],[a,b,p,q]=r.box,alongX=p-a>=q-b,[u0,u1,w0,w1]=alongX?[a,p,b,q]:[b,q,a,p],d=dice(round(1e3*abs(a+3*b)+7)),out=[]
 let w=w0+.004
 while(w<w1-.01){
  let wide=.18+.08*d();const left=w1-.004-w;if(left-wide<.18)wide=left<=.265?left:left/2
  const gap=.003+.004*d(),lo=w,hi=w+wide-gap;w+=wide
  // A hole in the floor cuts the boards that run into it.
  const g=r.gap&&(alongX?r.gap:[r.gap[1],r.gap[0],r.gap[3],r.gap[2]]),cut=g&&g[1]<hi&&g[3]>lo?[[u0+.005,g[0]],[g[2],u1-.005]]:[[u0+.005,u1-.005]]
  const add=(s,e,l,h)=>out.push({n:out.length,alongX,box:alongX?[s,l,e,h]:[l,s,h,e],loose:false})
  for(const [s,e] of cut)if(e-s>.05)add(s,e,lo,hi)
  // One that the hole meets on its long side is sawn along it and stays as a strip.
  if(cut.length>1)for(const [l,h] of [[lo,min(hi,g[1])],[max(lo,g[3]),hi]])if(h-l>.01)add(max(u0+.005,g[0]),min(u1-.005,g[2]),l,h)
 }
 const one=out[Math.floor(out.length*.62)];if(one&&!r.gap&&LOOSE.has(name))one.loose=true
 return out
}
export function floor(put,c,name){
 const r=c.rooms[name],[a,b,p,q]=r.box,y=c.floors[r.level],n=round(1e3*abs(a+7*b)+31*r.level)
 if(!r.level){(r.floor==='edge'?onEdge:trodden)(put,r.box,y,n,{earth:TONE.soil,slabs:TONE.schist}[r.floor]??TONE.larch);return}
 const list=boards(c,name),alongX=list[0].alongX,k=r.floor==='larch'?TONE.swept:TONE.larch
 // Joists lie the short way and reach a hand into the walls.
 const [s,e]=alongX?[a,p]:[b,q],m=Math.ceil((e-s)/.66),low=y-c.deck,high=y-THICK-.001,joists=Array.from({length:m},(_,i)=>s+(i+.5)*(e-s)/m),R=min(.062,(high-low)/2)
 for(const [i,u] of joists.entries()){const h=(low+high)/2,H=(high-low)/2,from=alongX?[u,h,b-.12]:[a-.12,h,u],to=alongX?[u,h,q+.12]:[p+.12,h,u],put2={...put,tri:(A,B,C,k)=>put.tri(...[A,B,C].map(P=>[P[0],h+(P[1]-h)*H/R,P[2],P[3]]),k)};log(put2,from,to,R,{n:n+i,tone:TONE.black*2,layer:SKIN.brown,square:.8,bend:.012,sag:0,taper:.03,rough:.03,step:.8})}
 for(const o of list)if(!o.loose)lay(put,o,y,k,n+o.n*13,joists,r)
}
// One board of an upper floor. Where people went for two hundred years it is
// hollow and pale, along the walls dark, and its nails stand out of the wood.
function lay(put,o,y,k,n,joists,r){
 const [a,b,p,q]=o.box,X=o.alongX,at=X?(s,w,h)=>[a+s,y-THICK+h,b+w]:(s,w,h)=>[a+w,y-THICK+h,b+s],L=X?p-a:q-b,W=X?q-b:p-a,[x0,z0,x1,z1]=r.box
 const own=.8+.4*dice(n+5)()
 const way=(s,w)=>{const x=X?a+s:a+w,z=X?b+w:b+s,e=min(x-x0,x1-x,z-z0,z1-z);return max(0,min(1,(e-.12)/.5))}
 plank(put,at,L,W,THICK,{n,tone:k,layer:SKIN.brown,bevel:.003,cup:-.0012,step:.5,wear:(s,w)=>.0022*way(s,w)*(1+sin((X?a+s:b+s)*2.3+n)),dust:.42,shade:(s,w,h)=>h<.5?.45:own*(.8+.56*way(s,w))*(1-.22*max(0,sin((X?a+s:b+s)*1.7+(X?b+w:a+w)*2.9+n%7)))})
 if(W>.07)for(const j of joists){const s=j-(X?a:b);if(s>.03&&s<L-.03)for(const w of W>.13?[.028+.008*sin(s*9+n),W-.03+.008*sin(s*5+n)]:[W/2])nail(put,at,s+.012*sin(n+w*70),w,THICK-.0022,.0056,TONE.iron)}
}
// Trodden earth: never level, dark and damp along the walls.
function trodden(put,[a,b,p,q],y,n,k){
 const d=dice(n),N=max(2,round((p-a)/.3)),M=max(2,round((q-b)/.3)),x0=a-.06,z0=b-.06,w=(p-a+.12)/N,l=(q-b+.12)/M
 const top=Array.from({length:N+1},(_,i)=>Array.from({length:M+1},(_,j)=>{const x=x0+i*w,z=z0+j*l,e=min(x-a,p-x,z-b,q-z);return [x,y+.005*sin(x*3.1+z*1.7)*sin(z*2.9-x)+.0045*(d()-.6)+(e<.1?.004:0),z,k*(.72+.4*min(1,max(0,e)/.7))*(.94+.12*d())]})),own=v=>v[3]
 put.skin(SKIN.earth,[0,0,1],[d(),d()]);for(let i=0;i<N;i++)for(let j=0;j<M;j++){const A=top[i][j],B=top[i+1][j],C=top[i+1][j+1],D=top[i][j+1];put.tri(A,D,C,own);put.tri(A,C,B,own)}
 // Its sides and its underside, so that it is a body.
 const rim=[];for(let i=0;i<N;i++)rim.push(top[i][0]);for(let j=0;j<M;j++)rim.push(top[N][j]);for(let i=N;i>0;i--)rim.push(top[i][M]);for(let j=M;j>0;j--)rim.push(top[0][j])
 const low=rim.map(v=>[v[0],y-.09,v[2],k*.5]),mid=[(a+p)/2,y-.09,(b+q)/2,k*.5];for(let i=0;i<rim.length;i++){const j=(i+1)%rim.length;put.tri(rim[i],rim[j],low[j],own);put.tri(rim[i],low[j],low[i],own);put.tri(low[i],low[j],mid,own)}
}
// A floor of split stones that were set on edge, close to each other, in rows
// across the room, with black earth between them. No row is straight and no
// two stones are as thick. Hooves have rounded them.
function onEdge(put,[a,b,p,q],y,n){
 const d=dice(n),e=(u,v)=>u+(v-u)*d(),X=p-a<q-b,[u0,u1,w0,w1]=X?[a-.05,p+.05,b-.05,q+.05]:[b-.05,q+.05,a-.05,p+.05],own=v=>v[3],N=round((u1-u0)/.06),M=round((w1-w0)/.075)
 // The seams between the rows. Each wavers by itself, by less than a finger.
 const wide=Array.from({length:M},()=>e(.6,1.45)),all=wide.reduce((a,b)=>a+b,0),f1=e(.11,.15),f2=e(.31,.37);let at=0
 const seams=[Array(N+2).fill(w0),...wide.map((v,i)=>{at+=v/all*(w1-w0);const g=i*.55+e(0,1),h=e(0,6);return Array.from({length:N+2},(_,k)=>max(w0,min(w1,w0+at+(i<M-1?.0095*sin(k*f1+g)+.0045*sin(k*f2+h):0))))})]
 const P=(u,h,w,k)=>X?[u,y+h,w,k]:[w,y+h,u,k],seam=(i,u)=>{const f=max(0,min(N,(u-u0)/(u1-u0)*N)),j=floor_(f);return seams[i][j]+(seams[i][j+1]-seams[i][j])*(f-j)}
 trodden(put,[a,b,p,q],y-.02,n+1,TONE.soil*.42)
 const tri=X?(a,b,c)=>put.tri(a,c,b,own):(a,b,c)=>put.tri(a,b,c,own)
 for(let i=0;i<M;i++)for(let u=u0-e(0,.2);u<u1-.02;){
  const l=min(u1-u,d()<.2?e(.07,.12):e(.12,.4)),s=max(u,u0),f=u+l;u+=l;if(f-s<.05)continue
  const g=e(.002,.006),x0=s+g,x1=f-g,xm=(x0+x1)/2+e(-.02,.02),h=e(-.007,.002),k=TONE.schist*.74*e(.6,1.3)*(d()<.14?.55:1),lo=x=>seam(i,x)+g*.6,hi=x=>seam(i+1,x)-g*.6,thin=min(hi(x0)-lo(x0),hi(xm)-lo(xm),hi(x1)-lo(x1));if(thin<.018)continue
  const c=e(.007,.018),v=min(.007+.007*d(),thin*.3),B=[[x0,lo(x0)],[xm,lo(xm)],[x1,lo(x1)],[x1,hi(x1)],[xm,hi(xm)],[x0,hi(x0)]].map(([u,w])=>P(u,-.045,w,k*.22)),tilt=e(-.0018,.0018),T=[[x0+c,lo(x0)+v],[xm,lo(xm)+v*.7],[x1-c,lo(x1)+v],[x1-c,hi(x1)-v],[xm,hi(xm)-v*.7],[x0+c,hi(x0)-v]].map(([u,w],i)=>P(u,h-.002*d()+(i%3===1?.002:0)+tilt*(i<3?1:-1),w,k))
  put.skin(SKIN.edge,X?[0,0,1]:[1,0,0],[d()*9,d()*9],SKIN.edge)
  tri(T[0],T[1],T[4]);tri(T[0],T[4],T[5]);tri(T[1],T[2],T[3]);tri(T[1],T[3],T[4]);for(let i=0;i<6;i++){const j=(i+1)%6;tri(B[i],B[j],T[j]);tri(B[i],T[j],T[i])}
  tri(B[0],B[4],B[1]);tri(B[0],B[5],B[4]);tri(B[1],B[3],B[2]);tri(B[1],B[4],B[3])
 }
}
// The one that nobody has nailed down lies a little askew and rocks.
export function loose(put,c,o){
 const y=c.floors[1],[a,b,p,q]=o.box,e=.002,X=o.alongX,L=(X?p-a:q-b)-.01,W=(X?q-b:p-a)-2*e
 plank(put,(s,w,h)=>{const k=2*s/L-1,y1=y-THICK+.002+h+.001,u=(X?a:b)+.004+s,v=(X?b:a)+e+w+k*e;return X?[u,y1,v]:[v,y1,u]},L,W,THICK-.001,{n:round(1e3*abs(a+b))+5,tone:TONE.larch*.98,layer:SKIN.brown,bevel:.004,step:.45,dust:.42,shade:(s,w,h)=>h<.5?.45:.8+.1*sin(s*2.1)})
}

// ── Ways up, and what holds a floor ──────────────────────────────────
export function climb(put,c,limit=Infinity){
 const [y0,y1]=c.floors,K=TONE.larch
 for(const l of c.levels){
  if(!l.at)continue
  if(l.kind==='ladder'){
   const [x,z]=l.at,h=y1+.9,z0=z+.62,on=y=>z0-(y-y0)*.62/(h-y0)
   const end=min(h,limit)
   for(const s of [-.21,.21])log(put,[x+s,y0,z0],[x+s,end,on(end)],.032,{n:51+round(s*9),tone:K,layer:SKIN.brown,bend:.01,sag:0,step:.5})
   for(let y=y0+.3;y<min(h-.1,limit-.02);y+=.28)log(put,[x-.235,y,on(y)],[x+.235,y,on(y)],.017,{n:round(y*90),up:[0,0,1],tone:K*1.3,layer:SKIN.brown,bend:.003,sag:.002,step:.16,shade:(P,f)=>1+.3*sin(PI*f)})
   continue
  }
  // A stair climbs along the longer side of its place.
  const b=l.at.length===4?l.at:[l.at[0]-.4,l.at[1]-1.3,l.at[0]+.4,l.at[1]+1.3],x=b[2]-b[0]>b[3]-b[1],n=round((y1-y0)/.2),len=x?b[2]-b[0]:b[3]-b[1]
  for(let i=1;i<=n;i++){
   const s=(x?b[0]:b[1])+len*(i-1)/n,e=s+len/n+.03,y=y0+(y1-y0)*i/n
   if(y>limit)break
   plank(put,x?(l,w,g)=>[s+w,y-.045+g,b[1]+l]:(l,w,g)=>[b[0]+l,y-.045+g,s+w],x?b[3]-b[1]:b[2]-b[0],e-s,.045,{n:i*31+7,tone:K,layer:SKIN.brown,bevel:.004,step:.2,wear:(l,w)=>.004*max(0,sin(PI*l/(x?b[3]-b[1]:b[2]-b[0])))**2*(1-abs(2*w/(e-s)-1)),shade:(l,w,g)=>g<.5?.7:.85+.4*sin(PI*l/(x?b[3]-b[1]:b[2]-b[0]))**2})
  }
 }
}
// From the paving to the floor beam, and exactly above it on to the roof.
export function props(put,c){
 for(const [x,z,more] of c.roof.props){
  log(put,[x,c.floors[0]-.03,z],[x,c.floors[1]-c.deck+.02,z],.075,{n:round(x*77+z*31),up:[1,0,0],tone:TONE.larch,layer:SKIN.brown,square:.6,sag:0,step:.4})
  if(more===undefined)log(put,[x,c.floors[1]-.01,z],[x,wallHead(c,x,z)-under,z],.07,{n:round(x*37+z*71),up:[1,0,0],tone:TONE.larch,layer:SKIN.brown,square:.6,sag:0,step:.4})
 }
}
