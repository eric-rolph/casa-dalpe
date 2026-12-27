import {HUE,SKIN} from './stone.js'

// The carpenter. Larch that was split and hewn by hand: silver where the
// weather gets at it, brown where it does not, black where smoke went by. And
// the few pieces of iron that a smith made for it.
//
// Everything is cut into a pile of triangles (timber.js) and is closed. A
// board lies in a frame of its own: s along it, w across it, h up from its back
// to the side that one sees, and at(s,w,h) says where that is in the house.
const {abs,ceil,cos,exp,hypot,max,min,PI,sin}=Math,mix=(a,b,t)=>a+(b-a)*t
export const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const unit=v=>{const l=hypot(...v)||1;return v.map(k=>k/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// Every corner brings its own brightness along as a fourth number.
const own=p=>p[3]

// Rings of corners, each like the last, closed at both ends. `way` tells which
// side is out: 1 where the corners run to the left for who looks along it.
// `round` lets the light run over the edges.
export function hull(put,rings,{layers=null,skin=()=>{},ends=true,round=false,bent=false}={}){
 const m=rings[0].length,mid=r=>{const c=[0,0,0,0];for(const p of r)for(let i=0;i<3;i++)c[i]+=p[i]/m;c[3]=r[0][3];return c}
 const a=mid(rings[0]),b=mid(ends&&!bent?rings.at(-1):rings[1]),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];let s=0
 for(let j=0;j<m;j++){const p=rings[0][j],q=rings[0][(j+1)%m],n=cross([p[0]-a[0],p[1]-a[1],p[2]-a[2]],[q[0]-a[0],q[1]-a[1],q[2]-a[2]]);s+=n[0]*d[0]+n[1]*d[1]+n[2]*d[2]}
 if(round)for(const [i,r] of rings.entries())for(let j=0;j<m;j++){const u=r[(j+1)%m],v=r[(j+m-1)%m],g=rings[min(rings.length-1,i+1)][j],h=rings[max(0,i-1)][j],n=unit(cross([u[0]-v[0],u[1]-v[1],u[2]-v[2]],[g[0]-h[0],g[1]-h[1],g[2]-h[2]]));r[j][4]=s>0?n:n.map(v=>-v)}
 const one=round?(a,b,c)=>a[4]&&b[4]&&c[4]?put.soft([a,b,c],[a[4],b[4],c[4]],[a[3],b[3],c[3]]):put.tri(a,b,c,own):(a,b,c)=>put.tri(a,b,c,own),tri=s>0?one:(a,b,c)=>one(a,c,b)
 for(let j=0;j<m;j++){
  const k=(j+1)%m;skin(layers?layers[j]:0,j)
  for(let i=1;i<rings.length;i++){const A=rings[i-1],B=rings[i];if((i+j)&1){tri(A[j],A[k],B[k]);tri(A[j],B[k],B[j])}else{tri(A[j],A[k],B[j]);tri(A[k],B[k],B[j])}}
 }
 if(!ends)return
 skin('end');for(let j=0;j<m;j++){const k=(j+1)%m,A=rings[0],B=rings.at(-1);tri(A[k],A[j],a);tri(B[j],B[k],b)}
}

// ── Poles and beams ──────────────────────────────────────────────────
// A young tree with the bark off, or a beam: eight strokes of the axe side by
// side. `square` 0 is round and 1 has four broad sides and narrow edges. It
// hangs a little and is bent, and it is thinner at its upper end. Never does it
// stand higher or wider than r, for it lies close under the slabs.
export function log(put,a,b,r,options={}){
 // A floor or roof may saw this log into several lengths. Pass through
 // the local transform (joist depth or ridge sag) to each retained end.
 if(put.fitLog)return put.fitLog({...put,fitLog:null},a,b,r,options)
 let {up=[0,1,0]}=options
 const {n=1,tone=.14,layer=SKIN.silver,square=0,bend=.008,sag=.005,taper=.12,rough=.07,step=.6,shade=null}=options
 const d=dice(n),q=(a,b)=>a+(b-a)*d(),v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...v),e=v.map(k=>k/l);if(abs(e[0]*up[0]+e[1]*up[1]+e[2]*up[2])>.98)up=abs(e[1])>.9?[1,0,0]:[0,1,0]
 const g=up[0]*e[0]+up[1]*e[1]+up[2]*e[2],p=unit(up.map((k,i)=>k-g*e[i])),s=cross(e,p),N=max(1,ceil(l/step)),t=mix(.414,.8,square),c=[[1,-t],[1,t],[t,1],[-t,1],[-1,t],[-1,-t],[-t,-1],[t,-1]]
 const side=q(-1,1)*bend,flats=c.map(()=>q(.86,1.12)),edge=c.map(()=>q(.93,1)),rings=[]
 for(let i=0;i<=N;i++){
  const f=i/N,free=i&&i<N?1:0,R=r*(1-taper*f)*(1-free*rough*d()),w=sin(PI*f),x=side*w,y=-sag*w-free*.0015*d(),O=[0,1,2].map(j=>a[j]+v[j]*f+p[j]*y+s[j]*x)
  rings.push(c.map(([h,o],j)=>{const k=R*edge[j]*(1-free*.035*d());const P=[0,1,2].map(i=>O[i]+p[i]*o*k*(o>.99?1/edge[j]:1)+s[i]*h*k);P.push(tone*flats[j]*(shade?shade(P,f):1));return P}))
 }
 const u=[d()*9,d()*9],drift=q(-.05,.05);put.skin(layer,unit(e.map((k,i)=>k+s[i]*drift)),u);hull(put,rings,{skin:(_,j)=>put.skin(layer,e.map((k,i)=>k+s[i]*drift),[u[0]+(j||0)*.37,u[1]],layer)})
}

// ── Boards ───────────────────────────────────────────────────────────
// L long, W wide, T thick. Its edges are broken by `bevel`. `wear` says how
// deep it is trodden or rubbed out at a place, `shade` how bright it is there.
// `back` is what one sees from behind, if that is another wood.
export function plank(put,at,L,W,T,{n=1,tone=.14,layer=SKIN.brown,back=layer,bevel=.0022,step=.45,rag=0,cup=0,wear=null,shade=null,mossy=0,dust=0}={}){
 const d=dice(n),q=(a,b)=>a+(b-a)*d(),b=min(bevel,W*.2,T*.3),wide=W>.09,O=at(0,0,0),S=unit(at(1,0,0).map((v,i)=>v-O[i])),A=unit(at(0,1,0).map((v,i)=>v-O[i])),drift=q(-.07,.07),flip=d()<.5?-1:1
 // Round the board: its face, its edge, its back, its other edge.
 const line=[[b,T,1],...wide?[[W*.27,T,1],[W*.52,T,1],[W*.76,T,1]]:[],[W-b,T,1],[W,T-b,.8],[W,b,.7],[W-b,0,.95],[b,0,.95],[0,b,.7],[0,T-b,.8]],face=wide?4:1,m=line.length
 const N=max(1,ceil(L/step)),stops=[0,b*1.2,...Array.from({length:N-1},(_,i)=>L*(i+1+q(-.2,.2))/N),L-b*1.2,L],even=q(.9,1.1),torn=[0,1].map(()=>line.map(()=>rag*d()))
 const rings=stops.map((s,i)=>{
  const last=stops.length-1,tip=i===0||i===last,o=.0012*d(),p=.0012*d()
  return line.map(([w,h,k],j)=>{
   const top=j<=face,X=min(W-(tip?b:0),max(tip?b:0,w))+(w<W/2?o:-p)*(w<W*.2||w>W*.8?1:0),z=top?max(T*.4,(tip?T-b:h)+(tip?0:cup*(1-(2*w/W-1)**2))-(wear?wear(s,w):0)):tip&&h<b?b:h
   const l=i<2?torn[0][j]:i>last-2?-torn[1][j]:0,P=at(s+l,X,z);P.push(tone*even*k*(tip?.7:1)*(shade?shade(s,w,h/T):1));return P
  })
 })
 // Dust and grey water have taken the red out of it.
 if(dust){const h=HUE[layer].map((v,i)=>v+([1.03,1,.93][i]-v)*dust);for(const r of rings)for(const p of r)p[3]=h.map(v=>v*p[3])}
 const u=[d()*9,d()*9],along=S.map((k,i)=>flip*(k+A[i]*drift)),layers=line.map((_,j)=>j<face?layer:j>=face+2&&j<=face+3?back:layer)
 hull(put,rings,{layers,skin:(k,j)=>put.skin(k==='end'?layer:k,along,u,undefined,mossy)})
}

// ── Iron ─────────────────────────────────────────────────────────────
// The head of a nail, driven home by hand: h is where the wood lies there.
export function nail(put,at,s,w,h,r,k){
 const ring=Array.from({length:5},(_,i)=>{const a=i*PI*.4+s*7+w*31;return [...at(s+cos(a)*r,w+sin(a)*r,h+.0002),k*.8]}),up=[...at(s,w,h+r*.34),k*1.5],low=[...at(s,w,h-.004),k*.5]
 const O=at(0,0,0),X=at(1,0,0).map((v,i)=>v-O[i]),Y=at(0,1,0).map((v,i)=>v-O[i]),Z=at(0,0,1).map((v,i)=>v-O[i]),c=cross(X,Y),t=c[0]*Z[0]+c[1]*Z[1]+c[2]*Z[2]>0
 put.skin(SKIN.iron,[0,1,0],[s*3,w*3]);for(let i=0;i<5;i++){const j=(i+1)%5;put.tri(up,ring[t?i:j],ring[t?j:i],own);put.tri(low,ring[t?j:i],ring[t?i:j],own)}
}
// Anything round and bent: hooks, handles, wire, a twig, a cord.
export function rod(put,pts,r,k,{layer=SKIN.iron,sides=6,taper=0,closed=false}={}){
 let up=[0,1,0];const N=pts.length,dir=i=>unit([0,1,2].map(j=>pts[closed&&i===N-1?1:min(N-1,i+1)][j]-pts[closed&&!i?N-2:max(0,i-1)][j]))
 {const d=dir(0);if(abs(d[1])>.8)up=[1,0,0]}
 const rings=pts.map((p,i)=>{const e=dir(i),g=up[0]*e[0]+up[1]*e[1]+up[2]*e[2],a=unit(up.map((v,j)=>v-g*e[j])),b=cross(e,a);up=a;const R=r*(1-taper*i/(N-1));return Array.from({length:sides},(_,m)=>{const t=m/sides*2*PI;return [...p.map((v,j)=>v+(a[j]*cos(t)+b[j]*sin(t))*R),k]})})
 const e=unit(pts.at(-1).map((v,j)=>v-pts[0][j]));put.skin(layer,e,[pts[0][0]*3,pts[0][2]*3]);hull(put,rings,{skin(){},round:sides>5,ends:!closed,bent:true})
}
// The strap of a hinge, drawn out under the hammer: broad at the pin, narrow
// behind, and at its end a leaf. Four nails.
export function strap(put,at,L,W,T,k,n=1){
 const d=dice(n),form=[[0,.9],[.05,1],[.16,.9],[.4,.72],[.68,.55],[.8,.42],[.835,.78],[.89,.95],[.94,.66],[1,.12]],line=[[-1,0],[-.92,.7],[-.25,1],[.25,1],[.92,.7],[1,0],[.5,-.2],[-.5,-.2]]
 const rings=form.map(([f,w])=>{const e=(d()-.5)*.0024;return line.map(([x,h])=>[...at(L*f,e+x*w*W/2,h*T*(1-.12*d())),k*(h>.8?1.25:.85)])})
 const u=[d()*5,d()*5];put.skin(SKIN.iron,[0,1,0],u);hull(put,rings,{skin(){}})
 for(const f of [.09,.3,.55,.88])nail(put,at,L*f,(d()-.5)*W*.12,T*.96,.0062,k*1.1)
}

// ── A door ───────────────────────────────────────────────────────────
// Seen from the pins the leaf runs along u. Boards and ledges lie behind the
// pins, so that the leaf comes free of the stone at every angle. s(u,y,d) says
// where a place on it is; `out` tells whether d looks into the open or into the
// room. The answer are the cracks where the day shows through.
export function leaf(put,W,H,{old,s,out,seed,larch,iron}){
 const r=dice(seed),n=Math.round(W/.2),D=.03,front=out?SKIN.silver:SKIN.brown,behind=out?SKIN.brown:SKIN.silver,t=min(.12,H*.17),cracks=[[0,0,.012,H],[W-.012,0,W+.006,H]],hand=H*.55,nailAt=[]
 let u=.012;for(let i=0;i<n;i++){
  const last=i===n-1,e=last?W-.012:.012+(W-.024)*(i+1)/n+(r()-.5)*.03,g=last?(old&&r(),0):old?.004+.006*r():.003,lo=.012+(old?.03*r()*r():0),hi=H-.012-(old?.02*r():0),from=u,wide=e-g-u
  plank(put,(a,b,h)=>s(from+b,lo+a,h-D),hi-lo,wide,D,{n:seed+i*17+3,tone:larch*(old?1:1.12),layer:front,back:behind,bevel:old?.0032:.0024,step:.24,rag:old?.012:0,
   // Black with wet at the foot, and pale and smooth where hands have pushed it.
   shade:(a,b,h)=>(1-.45*exp(-a/(old?.16:.08)))*(1+.32*exp(-(((from+b-W+.1)/.13)**2)-((lo+a-hand)/.2)**2))*(h<.5&&!out||h>.5&&out?1.25:.9)})
  cracks.push([u,0,e-g,lo],[u,hi,e-g,H+.006]);if(!last)for(const [a,b] of [[0,H*.16],[H*.16+t,H*.78],[H*.78+t,H]])cracks.push([e-g,a,e,b]);nailAt.push(u+wide*.27,u+wide*.73);u=e
 }
 // Two ledges across the back, one strap in front of each.
 for(const [i,y] of [H*.16,H*.78].entries()){
  const at=(a,b,h)=>s(.05+a,y+b,-D-h+.002);plank(put,at,W-.1,t,.028,{n:seed+91+i,tone:larch*(out?.95:1.2),layer:behind,bevel:.007,step:.3})
  for(const [j,x] of nailAt.entries())if(x>.075&&x<W-.075){const b=t*(j%2?.3:.68);nail(put,at,x-.05,b,.028,.0068,iron)
   // The points come out in front and are bent over there.
   nail(put,(a,b,h)=>s(a,b,h),x+.004,y+b,0,.0042,iron*.9)}
  strap(put,(a,b,h)=>s(.008+a,y+t*.5+b,h-.0004),W*.6,min(.05,t*.42),.0055,iron,seed+7+i)
  rod(put,[-.034,-.012,.012,.034].map(b=>s(.0105,y+t*.5+b,.007)),.0098,iron*1.2,{sides:7})
 }
 if(W<.42)return cracks
 // A bolt of wood that slides behind the stone, in two keepers, with a peg to
 // push it. Hands have made it shine.
 const y=hand,at=(a,b,h)=>s(W-.27+a,y+b,h+.011);plank(put,at,.262,.036,.017,{n:seed+31,tone:larch*1.5,layer:SKIN.brown,bevel:.004,step:.09})
 for(const a of [.035,.185]){const k=(h,b,c)=>s(W-.27+a+b,y-.022+h,c-.0012);plank(put,k,.08,.032,.043,{n:seed+33+a*9,tone:larch*.95,layer:SKIN.brown,bevel:.005,step:.1});}
 rod(put,[[0,.026],[0,.05],[.001,.062]].map(([a,h])=>s(W-.27+.128+a,y+.018,h)),.0085,larch*1.7,{layer:SKIN.brown,sides:7,taper:.25})
 // From the other side one draws the leaf shut by a piece of bent branch.
 rod(put,[[0,-.012],[.012,-.045],[.045,-.052],[.1,-.05],[.135,-.044],[.147,-.012]].map(([a,h])=>s(W-.085,y-.02+a,h)),.0095,larch*1.5,{layer:behind,sides:7})
 return cracks
}
