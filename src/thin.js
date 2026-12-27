// The walls people see and touch: thin schist, laid dry, one stone at a time.
// houses.js still builds its dressed blocks, because work scenes, shadows and
// the solid world use them. The surface shader sets those back a hand's width
// of dark, and the slabs laid here stand in front, where the old faces were.
import * as T from 'three'
import {jointProfile} from './masonry.js'
const {abs,min,max,floor,ceil,round,sin,cos,hypot,PI}=Math
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const LEVELS=[.47,1.02,2.52],CELL=.01,PEAK=5.52,PITCH=.687,DEEP=-.062
// Openings, sills, lintels and boards a stone has to stop at: a, b, low, high
// on the wall, seen from outside. The bed joints of the pointing scenes come on top.
const doorway=[[-.885,.885,-1,2.5],[-1.045,1.045,2.34,2.51],[-1.055,1.055,-1,.165]]
const window_=(c,w,sill)=>[[c-w/2-.005,c+w/2+.005,sill,2.5],[c-w/2-.095,c+w/2+.095,sill-.004,sill+.1],[c-w/2-.165,c+w/2+.165,2.34,2.51]]
const loft=[[-.425,.425,3.74,4.76],[-.558,.558,3.672,3.822],[-.558,.558,4.68,4.828],[-.395,.395,3.445,3.612]]
const holes=[[...doorway,...window_(-2.38,1.25,1),...window_(2.38,1.25,1)],window_(0,1.3,1.25),loft,[...window_(0,1.26,1),...loft]]
// How far each spot of a wall stands out, as one small picture per house. The
// shader reads the shade of a joint and the short shadow of a ledge from it.
// First and lowest metre, then the place in the picture: outside front, back,
// west, east, then the same four from the room.
const MAP=2048,DOTS=1/.0086,FLOOR=-.065,SPAN=.115,slots=[[-4.06,-.45,0,0],[-4.06,-.45,0,463],[-2.86,-.45,0,926],[-2.86,-.45,665,926],[-3.6,-.05,944,0],[-3.6,-.05,944,463],[-2.4,-.05,1330,926],[-2.4,-.05,1330,1488]],
 room4=[[944,463],[944,463],[665,692],[665,692],[837,463],[837,463],[558,560],[558,560]]
const eaves=()=>3.487,gable=x=>PEAK-PITCH*abs(x)-.118
// Where a face stands: its origin and the way to the right along it. Out is up cross right.
const outer=[[0,2.8,1,0],[0,-2.8,-1,0],[-4,0,0,1],[4,0,0,-1]],inner=[[0,2.353,-1,0],[0,-2.353,1,0],[-3.553,0,0,-1],[3.553,0,0,1]]

// Stone by stone upward. Each column knows how high it stands and what it
// will run into next. The lowest level place gets the next stone.
function lay({x0,x1,base,top,stops,r,put,skew=1}){
 const n=round((x1-x0)/CELL),h=new Float32Array(n),lid=Array.from({length:n},()=>[]),at=new Uint8Array(n),done=new Uint8Array(n),seam=new Uint8Array(n+1)
 for(const {a,b,lo,hi} of stops)for(let i=max(0,ceil((a-x0)/CELL));i<min(n,floor((b-x0)/CELL));i++){const x=x0+(i+.5)*CELL;lid[i].push([typeof lo==='number'?lo:lo(x),typeof hi==='number'?hi:hi(x)])}
 const roof=i=>at[i]<lid[i].length?lid[i][at[i]][0]:top(x0+(i+.5)*CELL)
 // No stone is thinner than this, so a smaller space counts as filled.
 const settle=i=>{while(!done[i]&&roof(i)-h[i]<.021){if(at[i]<lid[i].length){h[i]=max(h[i],lid[i][at[i]++][1])}else done[i]=1}}
 for(let i=0;i<n;i++){lid[i].sort((p,q)=>p[0]-q[0]);h[i]=base(x0+(i+.5)*CELL);settle(i)}
 for(let guard=0;guard<9000;guard++){
  let m=-1,low=1e9;for(let i=0;i<n;i++)if(!done[i]&&h[i]<low){low=h[i];m=i}
  if(m<0)break
  let l=m,q=m+1;const level=(i,j)=>i>=0&&i<n&&!done[i]&&abs(h[i]-h[j])<.0095&&h[i]-low<.024
  while(level(l-1,l))l--;while(level(q,q-1))q++
  const L=l>0&&!done[l-1]?h[l-1]-h[l]:9,R=q<n&&!done[q]?h[q]-h[q-1]:9,W=(q-l)*CELL,rise=min(L,R)
  let room=9;for(let i=l;i<q;i++)room=min(room,roof(i)-h[i])
  // A narrow slot: a chip driven in, or just the dark.
  if(W<.05){
   // Beside a tall block it takes several, one on the other.
   const up=min(rise,room,.03+.09*r()),driven=W>.027&&up>.02&&(r()<.86||rise>.06);if(driven)put({a:x0+l*CELL,b:x0+q*CELL,h,l,q,x0,t:up,chip:true})
   const on=rise<9?driven&&rise-up>.025?up:min(rise,.12):.05
   for(let i=l;i<q;i++){h[i]=min(roof(i),h[i]+on);settle(i)}
   continue
  }
  // How thick. Often what brings the bed level with its neighbour again.
  let k=r(),t=k<.3?mix(.032,.06,r()):k<.62?mix(.055,.1,r()):k<.84?mix(.09,.15,r()):mix(.14,.235,r())
  if(rise<.12&&rise>.028&&r()<.5)t=rise+(r()-.5)*.008
  else if(rise<.03&&k<.62&&r()<.7)t=rise+mix(.034,.06,r())
  // How long. Thin ones break short or run on, the thickest are blocks, set
  // now and then between the beds.
  let w=t>.13?t*mix(1.35,3.4,r()):clamp(t*mix(2.6,r()<.35?12:7,r()),.1,t>.09?.8:.68)
  if(W-w<.075)w=W<.82?W:W/2
  const left=w>=W?true:L<R?r()<.72:r()<.28
  let a=left?l:q-round(w/CELL),b=left?l+round(w/CELL):q;b=min(b,q);a=max(a,l)
  // Never a joint above a joint.
  if(b-a<q-l)for(let j=0;j<7;j++){const e=left?b:a;let bad=false;for(let i=max(0,e-3);i<=min(n,e+3);i++)if(seam[i])bad=true;if(!bad)break;if(left)b=min(q,b+(j%2?-j:j+1)*2);else a=max(l,a-(j%2?-j:j+1)*2)}
  if(b-a<5){if(left)b=min(q,a+6);else a=max(l,b-6)}
  room=9;for(let i=a;i<b;i++)room=min(room,roof(i)-h[i])
  if(room-t<.034)t=room<.17?room:t>.07?t-.036:t+0
  t=min(t,room)
  // Where a day's work ends, the big ones stop level with the string.
  if(t>.065)for(const y of LEVELS)if(h[a]<y-.034&&h[a]+t>y+.012)t=y-h[a]+(r()-.5)*.016
  const s=put({a:x0+a*CELL,b:x0+b*CELL,h,l:a,q:b,x0,t,roof,tilt:(r()-.5)*.05*skew})
  for(let i=a;i<b;i++){h[i]=min(roof(i),max(h[i]+.02,s(x0+(i+.5)*CELL)));settle(i)}
  seam.fill(0,a+1,b);seam[a]=seam[b]=1
 }
}

// All slabs of a house go into one indexed mesh. The first index list has the
// whole stones, the second only their faces, for a house across the yard.
class Pile{
 constructor(){this.n=0;this.cap=1<<16;this.p=new Float32Array(this.cap*3);this.c=new Uint8Array(this.cap*4);this.uv=new Float32Array(this.cap*2);this.stones=[];this.map=new Uint8Array(MAP*MAP).fill(round((-.048-FLOOR)/SPAN*255))}
 mark(slot,a,b,ya,yb,za,zb){
  const [u0,y0,px,py]=slots[slot],[w,h]=room4[slot];if(b<a){[a,b]=[b,a];[ya,yb]=[yb,ya];[za,zb]=[zb,za]}
  for(let i=max(0,ceil((a-u0)*DOTS-.5));i<min(w,(b-u0)*DOTS-.5);i++){
   const f=clamp(((i+.5)/DOTS+u0-a)/(b-a||1))
   for(let k=0;k<ya.length-1;k++){
    const lo=(mix(ya[k],yb[k],f)-y0)*DOTS,hi=(mix(ya[k+1],yb[k+1],f)-y0)*DOTS,z0=mix(za[k],zb[k],f),z1=mix(za[k+1],zb[k+1],f)
    for(let j=max(0,ceil(lo-.5));j<=min(h-1,hi-.5);j++)this.map[px+i+(py+j)*MAP]=clamp((mix(z0,z1,(j+.5-lo)/(hi-lo||1))-FLOOR)/SPAN)*255
   }
  }
 }
 vertex(x,y,z,c,k,id,v){
  if(this.n===this.cap){this.cap*=2;for(const [key,size] of [['p',3],['c',4],['uv',2]]){const old=this[key];this[key]=new old.constructor(this.cap*size);this[key].set(old)}}
  const i=this.n++;this.p[3*i]=x;this.p[3*i+1]=y;this.p[3*i+2]=z
  for(let j=0;j<3;j++)this.c[4*i+j]=clamp(c[j]*k)*255;this.c[4*i+3]=255
  this.uv[2*i]=8+id;this.uv[2*i+1]=v;return i
 }
}
const tones=[[0x9a917e,.25],[0x827c70,.20],[0xa3967b,.17],[0xa58c66,.11],[0x6c6860,.10],[0xb3a994,.07],[0x575550,.05],[0x8a6a4c,.03],[0x7a7b76,.05]].map(([c,k])=>[new T.Color(c).toArray(),k])
const warm=[0,0,1,1.6,-1,.3,-1.2,1.5,-1.1]

export function thinWalls(root,{id,material,flue,seed=id==='A'?5113:7741}){
 const r=dice(seed),pile=new Pile(),q=(a,b)=>a+(b-a)*r()
 // Colour drifts over the wall in patches, warmer to the south.
 const drift=(x,y,z)=>.55*sin(x*1.9+y*1.3+z*.7+seed)+.45*sin(x*.8-y*2.6+z*2.3)+(z>2?.35:z<-2?-.45:0)
 function tone(x,y,z){
  const d=drift(x,y,z);let sum=0;const w=tones.map(([,k],i)=>{const v=k*Math.exp(warm[i]*d*.75);sum+=v;return v})
  let k=r()*sum,i=0;while(i<w.length-1&&(k-=w[i])>0)i++
  const g=q(.8,1.2),o=q(-.035,.035);return [tones[i][0][0]*g*(1+o),tones[i][0][1]*g,tones[i][0][2]*g*(1-o)]
 }
 // One stone. cols: points along the wall in plan with the way out of it,
 // s their distance from the left end. lo and hi give its edges.
 function stone({cols,lo,hi,out,rows,col,layer,inside=false}){
  const first=pile.n,id=r(),K=cols.length,wave=q(0,99),S=cols[K-1].s,H=hi(S/2)-lo(S/2)
  const lean=q(-.09,.11)*min(H,.1),turn=q(-.03,.03)*min(1,.3/S),cut=min(.3*H,q(.005,.013)),slip=[q(-.35,.35),q(-.35,.35)].map(v=>clamp(v*H,-.012-.04*max(0,H-.1),.012+.04*max(0,H-.1)))
  const nip=[q(.1,.5),q(.1,.5),q(.05,.42),q(.05,.42)].map(v=>v*min(H,.07+.22*max(0,H-.1))),R=rows.length
  // Mica splits off in sheets, so a face goes back by steps, not by slopes.
  const ledge=[];for(let j=0;j<R;j++)ledge.push(j&&rows[j]-rows[j-1]<.07?ledge[j-1]+(r()<.5?-1:1)*q(.003,.0085):q(-.003,.003))
  const grid=[],ys=[],zs=[]
  for(let i=-1;i<=K;i++){
   const c=cols[clamp(i,0,K-1)],end=i<0||i>=K,s=c.s,k0=max(0,1-s/.045),k1=max(0,1-(S-s)/.045)
   const b=lo(s)+(nip[0]*k0+nip[1]*k1)*.55,t=hi(s)-(nip[2]*k0+nip[3]*k1),row=[]
   for(let j=-1;j<=R;j++){
    const back=end||j<0||j>=R,f=j<0?0:j>=R?1:rows[j],rim=j<=0||j>=R-1,v=f
    let z=back?DEEP:out+lean*(f-.5)*2+turn*(s-S/2)+(rim||i===0||i===K-1?-cut*q(.4,1.5):ledge[j]+q(-.0025,.0025)*(c.corner?2:1))
    if(!back)z=clamp(z,-.0095,inside?.03:.052) // shutters and shelves begin there
    const y=mix(b,t,f)+(rim&&!end?q(-.0016,.0016):0)+(back&&!end?(j<0?-1:1)*-.002:0)
    // The broken ends lean, and never run quite upright.
    const along=(i<=0?slip[0]:i>=K-1?slip[1]:0)*(f-.5)*2
    if(!end&&j>=0&&j<R){(ys[i]??=[]).push(y);(zs[i]??=[]).push(z)}
    const shade=back?.06:rim?.8:i===0||i===K-1?.85:q(.93,1.07)
    row.push(pile.vertex(c.x+c.nx*z+c.ux*along,y,c.z+c.nz*z+c.uz*along,col,shade,id,v))
   }
   grid.push(row)
  }
  for(let i=0;i<K-1;i++){
   const c=cols[i],d=cols[i+1];if(c.nx!==d.nx||layer===9)continue
   const side=abs(c.nx)>.5,slot=(inside?4:0)+(side?((c.nx<0)!==inside?2:3):(c.nz>0)!==inside?0:1)
   pile.mark(slot,side?c.z:c.x,side?d.z:d.x,ys[i],ys[i+1],zs[i],zs[i+1])
  }
  pile.stones.push({first,count:pile.n-first,grid,layer,K,R,top:hi(S/2),low:lo(S/2),inside})
 }
 const split=H=>H<.036?[0,.5,1]:H<.066?[0,q(.3,.42),q(.62,.76),1]:H<.11?(k=>r()<.6?[0,k*.55,k,k+.045,mix(k,1,.55),1]:[0,q(.2,.28),q(.46,.56),q(.76,.84),1])(q(.35,.65)):((k,l)=>[0,k*.5,k,k+.03,l,l+.03,mix(l,1,.5),1])(q(.26,.4),q(.58,.74))
 const stage=y=>y<LEVELS[0]?4:y<LEVELS[1]?6:y<LEVELS[2]?7:8
 // Corner stones first. They tie both faces, long and short by turns.
 const stops=outer.map((_,i)=>holes[i].map(([a,b,lo,hi])=>({a,b,lo,hi})))
 // Bed joints where the pointing scenes work. Slabs leave them open.
 for(let k=0;k<8;k++){
  const at=jointProfile(k,root),p=at(0),e=at(1),face=[0,0,0,1,2,2,3,3][k],a=min(p.x,e.x),b=max(p.x,e.x),line=x=>at((x-p.x)/(e.x-p.x)).y
  stops[face].push({a,b,lo:x=>line(x)-.013,hi:x=>line(x)+.013})
 }
 const ring=[0,3,1,2],half=[4,4,2.8,2.8]
 // Four faces round a corner each: the house, and later the chimney.
 function corners({faces,half,y0,y1,legs,high,layer,list}){
  ring.forEach((f,k)=>{
   const g=ring[(k+1)%4],[fx,fz,ux,uz]=faces[f],[gx,gz,wx,wz]=faces[g],A=half[f],B=half[g]
   let y=y0,j=k
   while(y<y1-.03){
    let H=r()<.3?q(high[0],high[1]):q(high[1],high[2]);if(y1-y-H<.05)H=y1-y
    const [s0,s1,l0,l1]=legs,long=j++%2,la=long?q(l0,l1):q(s0,s1),lb=long?q(s0,s1):q(l0,l1),out=q(.01,.036),c=q(.004,.011)
    // Out of a face is up cross right.
    const cols=[],S0=la-c,steps=L=>max(2,round(L/.085))
    for(let i=0,N=steps(la);i<=N;i++){const s=S0*i/N,u=A-la+s;cols.push({x:fx+ux*u,z:fz+uz*u,nx:-uz,nz:ux,ux,uz,s,corner:i===N})}
    for(let i=0,N=steps(lb);i<=N;i++){const s=(lb-c)*i/N,u=-B+c+s;cols.push({x:gx+wx*u,z:gz+wz*u,nx:-wz,nz:wx,ux:wx,uz:wz,s:S0+c*1.4+s,corner:!i})}
    const a=q(-.006,.006),b=q(-.006,.006),low=y+.004,top=y+H-.004,L=cols.at(-1).s
    const lo=s=>low+a*(s/L-.5)+.002*sin(s*31+y*50),hi=s=>top+b*(s/L-.5)+.003*sin(s*23+y*70)
    stone({cols,lo,hi,out,rows:split(H),col:tone(fx+ux*A,y,fz+uz*A),layer:layer(y+H-.012)})
    list[f].push({a:A-la-.003,b:A+.2,lo:y,hi:y+H});list[g].push({a:-B-.2,b:-B+lb+.003,lo:y,hi:y+H})
    y+=H
   }
  })
 }
 corners({faces:outer,half,y0:-.42,y1:3.487,legs:[.17,.31,.38,.74],high:[.06,.095,.175],layer:y=>y<.3?3:stage(y),list:stops})
 function face(origin,x0,x1,base,top,list,inside,layer=stage){
  const [ox,oz,ux,uz]=origin,nx=-uz,nz=ux
  lay({x0,x1,base,top,stops:list,r,put({a,b,h,l,q:e,x0:from,t,roof,tilt=0,chip}){
   // Lies on what is below it, straight, touching at the highest points.
   const gap=q(.0025,.0055),W=b-a,mid=(a+b)/2,near=x=>h[clamp(floor((x-from)/CELL),l,e-1)]
   let sx=0,sy=0,sxx=0,sxy=0,n=0;for(let i=l;i<e;i++){const x=from+(i+.5)*CELL-mid;sx+=x;sy+=h[i];sxx+=x*x;sxy+=x*h[i];n++}
   const slope=n>2?clamp((n*sxy-sx*sy)/(n*sxx-sx*sx||1),-.09,.09):0;let off=-9;for(let i=l;i<e;i++)off=max(off,h[i]-slope*(from+(i+.5)*CELL-mid))
   const under=x=>off+slope*(x-mid),up=clamp(slope*.5+tilt,-.08,.08),bow=q(-.004,.005)*min(1,W/.3)
   let over=x=>under(mid)+t+up*(x-mid)+bow*(1-((x-mid)*2/W)**2)
   if(!chip){let low=9;for(let i=l;i<e;i++){const x=from+(i+.5)*CELL;low=min(low,roof(i)-over(x))}if(low<0){const f=over;over=x=>f(x)+low}}
   const N=chip?2:clamp(round(W/.062),2,10),cols=[],gl=q(.002,.006),gr=q(.002,.006)
   for(let i=0;i<=N;i++){const x=a+gl+(W-gl-gr)*(i+(i&&i<N?q(-.25,.25):0))/N;cols.push({x:ox+ux*x,z:oz+uz*x,nx,nz,ux,uz,s:x-a-gl})}
   const p=q(0,9),lo=s=>under(a+gl+s)+gap+.0016*sin(s*61+p),hi=s=>max(lo(s)+.012,over(a+gl+s)-gap+.0022*sin(s*43+p*2)),H=hi(W/2)-lo(W/2)
   // A few stand well out of the wall and catch the low sun.
   const far=r(),out=inside?q(-.003,.016):chip?q(-.006,.008):far<.12?q(.03,.044):far<.24?q(-.004,.004):q(.004,.027)
   const wx=ox+ux*mid,wz=oz+uz*mid,y=under(mid)
   stone({cols,lo,hi,out,rows:split(H),col:tone(wx,y,wz),layer:layer(y+H-.012),inside})
   return over
  }})
 }
 outer.forEach((o,i)=>face(o,-half[i],half[i],()=>-.42,i<2?eaves:gable,stops[i],false))
 const rooms=[3.556,3.556,2.356,2.356]
 // Seen from the room left and right change places.
 inner.forEach((o,i)=>face(o,-rooms[i],rooms[i],()=>.07,i<2?eaves:gable,holes[i].slice(i?0:0).map(([a,b,lo,hi])=>({a:-b,b:-a,lo,hi})).filter(s=>!(i===0&&s.hi<.2)&&!(i>1&&s.hi===3.612)),true))
 // The chimney above the slates, laid with the same hands.
 const [cx,cz,W,foot,head]=flue,sides=[[cx,cz+W,1,0],[cx,cz-W,-1,0],[cx-W,cz,0,1],[cx+W,cz,0,-1]],round4=[W,W,W,W],free=sides.map(()=>[])
 corners({faces:sides,half:round4,y0:foot,y1:head,legs:[.12,.24,.3,.52],high:[.035,.06,.11],layer:()=>9,list:free})
 sides.forEach((o,i)=>face(o,-W,W,()=>foot,()=>head,free[i],false,()=>9))
 // While the wall grows one looks down on it: flat stones side by side across
 // its thickness, at the two heights below the eye.
 pile.crown={4:[],6:[]}
 for(const [key,y] of [[4,.468],[6,1.012]])outer.forEach(([ox,oz,ux,uz],f)=>{
  const end=half[f]-(f>1?.447:0),list=pile.crown[key]
  for(let u=-end;u<end-.03;){
   let w=q(.14,.44);if(end-u-w<.09)w=end-u
   if(!f&&u<.9&&u+w>-.9){if(u>-.94){u=.9;continue}w=-.9-u}
   const k=r(),cut=k<.2?[0,1]:k<.7?[0,q(.32,.68),1]:[0,q(.24,.36),q(.6,.74),1]
   for(let j=1;j<cut.length;j++){
    const a=u+q(.002,.008),b=u+w-q(.002,.008),c=mix(-.44,-.006,cut[j-1])+q(.002,.007),d=mix(-.44,-.006,cut[j])-q(.002,.007),h=y+q(.006,.03),tip=q(-.012,.012),id=r(),col=tone(ox+ux*u,y,oz+uz*u),m=min(b-a,d-c)
    const n=[0,1,2,3].map(()=>m*q(.06,.34)),rim=[[a+n[0],c],[b-n[1],c],[b,c+n[1]],[b,d-n[2]],[b-n[2],d],[a+n[3],d],[a,d-n[3]],[a,c+n[0]]],mu=(a+b)/2,md=(c+d)/2
    const at=(x,o,y,k)=>pile.vertex(ox+ux*x-uz*o,y+tip*(x-mu)/(b-a),oz+uz*x+ux*o,col,k,id,9)
    const rings=[[1.02,-.1,.3],[1,-.007,.85],[1-.016/m,0,1]].map(([f,up,k])=>rim.map(([x,o])=>at(mu+(x-mu)*f+q(-.002,.002),md+(o-md)*f+q(-.002,.002),h+up+(up?0:q(-.002,.002)),k))),mid=at(mu,md,h+q(-.003,.003),1)
    for(let i=0;i<8;i++){const o=(i+1)%8;for(let g=0;g<2;g++)list.push(rings[g][i],rings[g+1][i],rings[g][o],rings[g][o],rings[g+1][i],rings[g+1][o]);list.push(rings[2][i],mid,rings[2][o])}
   }
   u+=w
  }
 })
 return finish(pile,root,id,material)
}

function finish(pile,root,id,material){
 const {n,stones}=pile,byte=a=>new T.InterleavedBufferAttribute(new T.InterleavedBuffer(a,4),3,0,true)
 // Colours and normals lie four bytes apart but count as three, so that the
 // material keeps the one program it has.
 const pos=new T.BufferAttribute(pile.p.slice(0,n*3),3),col=byte(pile.c.slice(0,n*4)),uv=new T.BufferAttribute(pile.uv.slice(0,n*2),2)
 const parts=[]
 const small=new Int8Array(n*4),normal=byte(small)
 for(const inside of [false,true]){
  const list=stones.filter(s=>s.inside===inside).sort((a,b)=>a.layer-b.layer),fine=[],plain=[],cut=[{},{}]
  for(const s of list){
   const g=s.grid,C=g.length,R=g[0].length
   for(let i=0;i<C-1;i++)for(let j=0;j<R-1;j++){
    // The four corners of the skirt would only meet in the dark.
    if((i===0||i===C-2)&&(j===0||j===R-2))continue
    const a=g[i][j],b=g[i+1][j],c=g[i+1][j+1],d=g[i][j+1];(i+j)&1?fine.push(a,b,c,a,c,d):fine.push(a,b,d,b,c,d)
   }
   const m=1+(s.R>>1),ks=[1];for(let i=3;i<C-2;i+=2)ks.push(i);ks.push(C-2)
   for(let k=0;k<ks.length-1;k++){const a=g[ks[k]],b=g[ks[k+1]];plain.push(a[1],b[1],b[m],a[1],b[m],a[m],a[m],b[m],b[R-2],a[m],b[R-2],a[R-2])}
   cut[0][s.layer]=fine.length;cut[1][s.layer]=plain.length
  }
  parts.push({inside,index:[fine,plain],cut})
 }
 // Normals from every triangle, then one small byte each.
 const N=new Float32Array(n*3),P=pos.array
 const crowns=[...pile.crown[4],...pile.crown[6]]
 for(const f of [...parts.map(p=>p.index[0]),crowns])for(let k=0;k<f.length;k+=3){
  const a=f[k]*3,b=f[k+1]*3,c=f[k+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2]
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
  for(const i of [a,b,c]){N[i]+=x;N[i+1]+=y;N[i+2]+=z}
 }
 for(let i=0;i<n;i++){const l=127/(hypot(N[3*i],N[3*i+1],N[3*i+2])||1);for(let j=0;j<3;j++)small[4*i+j]=round(N[3*i+j]*l)}
 const solid=(name,list)=>{
  const g=new T.BufferGeometry();g.setAttribute('position',pos);g.setAttribute('normal',normal);g.setAttribute('color',col);g.setAttribute('uv',uv)
  g.setIndex(new T.BufferAttribute(new Uint32Array(list),1))
  g.boundingBox=new T.Box3(new T.Vector3(-4.1,-.45,-2.9),new T.Vector3(4.1,5.5,2.9));g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
  const m=new T.Mesh(g,material);m.name=name;m.userData.soft=true;m.receiveShadow=true;m.castShadow=false;m.raycast=()=>{};root.add(m);return m
 }
 // The model on the bench takes what has a slash in its name: the light ones.
 const meshes=parts.map(({inside,index,cut})=>index.map((list,k)=>{
  const m=solid(id+(inside?'inner':'outer')+(k?'/':' ')+'slabs',list);m.userData.cut=cut[k];m.onBeforeRender=(a,b,camera)=>near(camera);return m
 })),crown=solid(id+' open top',crowns)
 // Which stones stand yet. A cut without stones takes the one below it. The
 // footings and the ruin keep their dressed blocks, a half built wall its open top.
 let stage=8,hot=true
 const till=(cut,s)=>{let n=0;for(const k in cut)if(+k<=s)n=max(n,cut[k]);return n}
 const show=(s,fire)=>{if(s===stage&&fire===hot&&shown)return;shown=true;stage=s;hot=fire;if(root.userData.skin)root.userData.skin.value=s<4?0:s<8?2:1;for(const pair of meshes)for(const m of pair)m.geometry.setDrawRange(0,s<4?0:till(m.userData.cut,s===8&&fire?9:s));crown.visible=s>3&&s<7;const low=pile.crown[4].length;crown.geometry.setDrawRange(s<6?0:low,s<6?low:pile.crown[6].length)}
 let shown=false
 const eye=new T.Vector3()
 // Across the yard nobody can tell a whole stone from its face.
 const near=camera=>{
  eye.setFromMatrixPosition(camera.matrixWorld);root.worldToLocal(eye)
  const d=hypot(max(0,abs(eye.x)-4),max(0,abs(eye.z)-2.8),max(0,eye.y-5)),[o,i]=meshes
  o[0].visible=d<9;o[1].visible=!o[0].visible;i[0].visible=d<4.5;i[1].visible=!i[0].visible&&d<24
 }
 show(8,true);meshes[0][1].visible=meshes[1][1].visible=false
 const relief=new T.DataTexture(pile.map,MAP,MAP,T.RedFormat);relief.magFilter=T.LinearFilter;relief.minFilter=T.LinearMipmapLinearFilter;relief.generateMipmaps=true;relief.unpackAlignment=1;relief.needsUpdate=true
 return {meshes:[...meshes.flat(),crown],show,near,relief,stats:{stones:stones.length,vertices:n,triangles:parts.map(p=>p.index.map(l=>l.length/3))}}
}

// ── In the surface shader of houses.js ────────────────────────────────────
// casaSkin 0 shows the dressed blocks as they were, 1 the thin schist, 2 the
// same on a wall still being built.
const LIME=new T.Color(0xd0c2a9).toArray().map(v=>v.toFixed(5)).join()
export const thinVertex=`
 vCasaP=position;
 #ifdef CASA_STONE
  vThin=step(7.5,uv.x);vBack=0.;
  // A strip of lime is metres long, its uv runs into the numbers of the slates.
  bool lime=all(lessThan(abs(color-vec3(${LIME})),vec3(.003)));
  if(casaSkin>.5&&(uv.x<3.||lime)){
   vec3 q=abs(position);
   // Outside, lime is pressed well into the joint and the edges of the stones stay free.
   if(lime){vBack=-1.;if(q.x>3.7||q.z>2.55)transformed-=vec3(normal.x,0.,normal.z)*.015;}
   else if(position.y>4.&&position.y<casaTop&&abs(position.x+2.88)<.4&&abs(position.z+1.9)<.4){transformed.xz=vec2(-2.88,-1.9)+(position.xz-vec2(-2.88,-1.9))*.86;vBack=1.;}
   else if(position.y+q.z*.687<5.47){
    if(q.x>3.93&&q.x<4.1&&q.z<2.9){transformed.x=sign(position.x)*3.952;vBack=1.;}
    else if(q.x>3.5&&q.x<3.62&&q.z<2.6){transformed.x=sign(position.x)*3.605;vBack=1.;}
    if(q.z>2.73&&q.z<2.9&&q.x<4.1){transformed.z=sign(position.z)*2.752;vBack=1.;}
    else if(q.z>2.3&&q.z<2.42&&q.x<3.8&&(q.x>1.1||position.y>.25)){transformed.z=sign(position.z)*2.405;vBack=1.;}
   }
   vCasaP=transformed;
  }
 #endif
`
export const thinHead=`
 #ifdef CASA_STONE
  uniform mat3 normalMatrix;uniform float casaSkin;uniform sampler2D casaRelief;varying float vThin,vBack;
  vec3 thinN=vec3(0.);float thinSun=1.,thinShade=1.,thinLime=0.;
  float thinHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float relief3(vec2 p,float lod){return textureLod(casaRelief,p,lod).r*${SPAN}-${-FLOOR};}
 #endif
`
// The sun's own shadow map is too coarse for a ledge of two centimetres.
// This stands in front of its getShadow and never calls itself.
export const thinSunlight=`
 #ifdef CASA_STONE
  #define getShadow(a,b,c,d,e,f) (thinSun*getShadow(a,b,c,d,e,f))
 #endif
`
const place=i=>{const [u,y,px,py]=slots[i];return `o=vec4(${u.toFixed(2)},${y.toFixed(2)},${px}.,${py}.);`}
// Sets diffuseColor for a slab and keeps its normal for later.
export const thinColour=`
 float far=length(vViewPosition);
 if(casaSkin>.5&&(vThin>.5&&vMapUv.y<8.||abs(vBack)>.5)&&vCasaP.y+abs(vCasaP.z)*.687<5.5){
  vec3 q=abs(vCasaP);vec4 o=vec4(9.);vec3 n=vec3(0.);float up3;
  bool side=q.x>3.9&&q.z>2.7?abs(vCasaN.x)>abs(vCasaN.z):q.x>3.9||q.z<2.33&&q.x>3.45||q.x>3.45&&q.z<2.45&&abs(vCasaN.x)>abs(vCasaN.z),out3=q.x>3.85||q.z>2.68;
  if(side){n.x=sign(vCasaP.x)*(out3?1.:-1.);if(vCasaP.x<0.){if(out3)${place(2)}else ${place(6)}}else{if(out3)${place(3)}else ${place(7)}}}
  else{n.z=sign(vCasaP.z)*(out3?1.:-1.);if(vCasaP.z>0.){if(out3)${place(0)}else ${place(4)}}else{if(out3)${place(1)}else ${place(5)}}}
  float stand=out3?(side?q.x-4.:q.z-2.8):(side?3.553-q.x:2.353-q.z);
  vec2 dot3=((vec2(side?vCasaP.z:vCasaP.x,vCasaP.y)-o.xy)*${DOTS.toFixed(3)}+o.zw)/${MAP}.;
  float px=log2(max(1.,length(fwidth(dot3))*${MAP}./1.5));
  // Shade: how deep this lies under the wall round it, close by and wider.
  float dip=.55*max(0.,relief3(dot3,max(px,2.2))-stand)+.6*max(0.,relief3(dot3,max(px,3.6))-stand);
  // Old lime round the windows of the room throws their light back in.
  if(!out3){
   vec2 w=side?(vCasaP.x>0.?vec2(vCasaP.z,vCasaP.y-1.75):vec2(9.)):vCasaP.z>0.?vec2(abs(vCasaP.x)-2.38,vCasaP.y-1.75):vec2(vCasaP.x,vCasaP.y-1.87);
   vec2 e=abs(w)-vec2(.63,w.y>0.?.62:.72);float away=length(max(e,0.))+.5*(texture2D(map,vCasaP.xy*.9+vCasaP.zz*.9).r-.55)+.16*(texture2D(map,vCasaP.xy*4.1+vCasaP.zz*3.7).r-.55);
   thinLime=(1.-smoothstep(.2,.36,away))*(1.-.6*smoothstep(.0,.012,stand-relief3(dot3,3.2)));
  }
  thinShade=exp(-dip*115.)*(1.+.8*clamp((stand-relief3(dot3,max(px,2.6)))*9.,0.,.16));
  #if NUM_DIR_LIGHTS>0
  vec3 L=directionalLights[0].direction*normalMatrix;float front=dot(L,n);
  if(front>.03&&far<22.){
   vec2 go=vec2(side?L.z:L.x,L.y)/front*${(DOTS/MAP).toFixed(6)};float hide=0.;
   for(int i=1;i<=6;i++){float dz=(float(i)-.35*float(i==1))*.0068;hide=max(hide,smoothstep(.0005,.0055,relief3(dot3+go*dz,px)-stand-dz));}
   thinSun=1.-hide*(1.-smoothstep(14.,22.,far));
   if(casaSkin>1.5&&vBack>.5&&vCasaN.y>.7)thinSun=1.;
  }
  #endif
 }
 if(vThin>.5){
  float id=fract(vMapUv.x);
  vec3 flat3=normalize(cross(dFdx(vCasaP),dFdy(vCasaP)));flat3*=sign(dot(flat3,vCasaN));
  vec3 soft=normalize(vCasaN),turn=normalize(mix(soft,flat3,.6*(1.-smoothstep(5.,14.,far))));
  vec3 a=abs(flat3);vec3 along=a.x>a.z?vec3(0.,0.,1.):vec3(1.,0.,0.),up=a.y>.75?vec3(0.,0.,1.):vec3(0.,1.,0.);
  if(a.y>.75)along=vec3(1.,0.,0.);
  vec2 wp=vec2(dot(vCasaP,along),dot(vCasaP,up)),at=wp*vec2(1.05,1.5)+id*vec2(7.31,3.17);
  vec3 tex=texture2D(map,at).rgb,streak=texture2D(map,wp*vec2(1.7,8.5)+id*vec2(3.7,9.1)).rgb,broad=texture2D(map,at*.31+.4).rgb;
  vec3 q3=abs(vCasaP);float green=smoothstep(.011,.088,tex.g-tex.r);
  float mineral=dot(tex,vec3(.33,.45,.22))+.13*green,vein=dot(streak,vec3(.4,.4,.2));
  float k=(.42+.95*mineral)*(.62+.62*vein);
  vec3 rock=vec3(k*1.05);
  // Iron has bled out of some of them, along the bedding.
  float iron=smoothstep(.45,.85,vein+.45*(thinHash(vec2(id,3.))-.45)+.4*(broad.r-.55));
  rock*=mix(vec3(1.),vec3(1.16,.98,.74),iron*(.1+.55*thinHash(vec2(id,7.))));
  if(thinHash(vec2(id,11.))<.03){float at3=dot(wp,vec2(.17,1.))+.05*(broad.g-.5),band=abs(at3-floor(at3/.13+.5)*.13),wide=max(.0035,fwidth(at3));rock=mix(rock,vec3(1.55,1.5,1.42)*(.7+.4*tex.g),(1.-smoothstep(wide*.6,wide*1.7,band))*min(1.,.005/wide)*.8);}
  // Lichen spreads in ragged rounds that run into each other, thick on a few
  // stretches in the sun and hardly any between. Moss sits on damp ledges at the foot of the north.
  vec2 dent=texture2D(normalMap,at).xy*2.-1.;
  if(vCasaP.y>.25&&max(q3.x-3.9,q3.z-2.7)>0.&&far<16.){
   float live=smoothstep(.42,.95,.5+.32*sin(vCasaP.x*2.3+vCasaP.y*1.1+vCasaP.z*1.6)+.3*sin(vCasaP.y*3.1-vCasaP.x*1.3+vCasaP.z*2.7)+.5*(broad.r-.55)-.3*step(vCasaP.z,-2.7)),cover=0.,rim=0.;
   for(int i=0;i<3;i++){
    float cell=i==0?.105:i==1?.061:.034;vec2 g=wp/cell+id*3.+float(i)*4.7,c=floor(g);float h=thinHash(c+.3),big=mix(.13,.36,h*h);
    vec2 off=g-c-.5-(vec2(thinHash(c+4.1),thinHash(c+8.7))-.5)*(1.-1.7*big);off.x*=.6+.6*thinHash(c+6.);
    off+=big*(.2*sin(off.yx*vec2(3.1,3.7)/big+h*40.)+.12*sin(off.yx*vec2(8.3,7.1)/big+h*90.));
    float d=length(off)/big+(.9*(tex.g-.5)+.55*dent.x*dent.y+.5*(vein-.5))*(1.3-float(i)*.2);
    // It thins out before its cell ends, or the edge would be a straight cut.
    vec2 rest=abs(g-c-.5);d+=1.6*smoothstep(.27,.5,max(rest.x,rest.y));
    float on=step(thinHash(c+2.2),live*(.8+.1*float(i))*smoothstep(.25,.55,thinHash(floor((c+.5-id*3.-float(i)*4.7)*cell/.19+id*5.)+float(i))))*(1.-smoothstep(.65,1.05,d))*(.6+.4*thinHash(c+7.7));
    if(on>cover){cover=on;rim=i==0?smoothstep(.35,.85,d):0.;}
   }
   cover*=(.55+.6*tex.g)*(1.-smoothstep(9.,16.,far));
   rock=mix(rock,vec3(.93,.99,.78)/max(vColor.rgb*2.6,vec3(.35))*(.62+.5*tex.g+.22*rim),min(1.,cover*1.25)*.72);
  }
  if(vCasaP.z<-2.68){float m=smoothstep(.35,.8,turn.y+.5*(broad.g-.35))*(1.-smoothstep(.25,.75,vCasaP.y+.3*(broad.r-.5)));rock=mix(rock,vec3(.38,.47,.17)*(.6+.8*tex.g)/max(vColor.rgb*1.6,vec3(.25)),m*.8);}
  diffuseColor.rgb=mix(rock*1.2,vec3(.70,.65,.555)*(.72+.4*tex.g)/max(vColor.rgb,vec3(.09)),thinLime*.86)*thinShade;
  vec2 fine=texture2D(normalMap,wp*vec2(2.2,5.4)+id*5.).xy*2.-1.;
  dent=(dent*1.1+fine*vec2(.35,.9))*(1.-smoothstep(4.,16.,far)*.8);
  thinN=normalize(turn+along*dent.x*sign(dot(cross(along,up),flat3))+up*dent.y);
 }else if(vBack>.5&&(casaSkin<1.5||vCasaN.y<.7&&vCasaP.y>.12)){
  // Behind the stones it is dark outside. In the room there is clay between them.
  if(casaSkin<1.5&&abs(vCasaP.x)<3.7&&abs(vCasaP.z)<2.55)diffuseColor.rgb=vec3(.3,.268,.218)*(.4+.7*texture2D(map,vMapUv*3.1).r)*(.42+.5*thinShade)/max(vColor.rgb,vec3(.05));
  else diffuseColor.rgb*=.06*thinShade;
 }
 else if(vBack<-.5){float g=texture2D(map,vMapUv*3.1).r;diffuseColor.rgb=mix(vec3(.3,.268,.218),vec3(.62,.57,.48),thinLime*.85)*(.45+.8*g)/max(vColor.rgb,vec3(.05))*pow(thinShade,.42);}
`
export const thinNormal=`if(vThin>.5){normal=normalize(normalMatrix*thinN);roughnessFactor=.93;}`
// Every stone drinks at its own pace, the joints take the rain last. A wet
// stone is not only darker, its colour comes out.
export const thinWet=`
 #ifdef CASA_STONE
  if(vThin>.5){
   film=smoothstep(.04,.62,film*(.7+.75*thinHash(vec2(fract(vMapUv.x),21.)))+.3*film*max(0.,thinN.y))*mix(.3,1.,clamp(thinShade,0.,1.));
   diffuseColor.rgb*=mix(vec3(1.),vColor.rgb/max(.02,dot(vColor.rgb,vec3(.3,.59,.11))),.55*film)*(1.-.12*film);
  }else if(abs(vBack)>.5)film*=.3;
 #endif
`
// The eaves keep the falling snow off. What the wind brings lies on the
// ledges, more of it low down and on the open gables.
export const thinSnow=`
 #ifdef CASA_STONE
  if(vThin>.5&&outside>.5){
   float open=(1.-smoothstep(.7,facade.x>-.03?3.6:2.1,vCasaP.y+1.1*drift))*(.55+.45*smoothstep(.3,.7,grit+drift));
   settle=max(settle,open*smoothstep(.3,.72,thinN.y+.3*(grit-.5)));
  }
 #endif
`
