import {found} from '../foundState.js'
import {TONE} from '../timber.js'
import {flag,HEARTH} from './mason.js'
import {SKIN} from './stone.js'
import {dice,hull,log,nail,plank,rod,strap} from './wood.js'

// What people and beasts have left in the two cabins, and what has grown over
// it since. All of it stands fast. The loose things have files of their own.
//
// Each entry has the form of a piece of houses.js: a name, a key, what cuts it
// into a pile and what it leaves in the way. It goes with the room it stands
// in: as soon as somebody lays another floor there or makes a fire, it has been
// carried out.
const {abs,cos,hypot,max,min,PI,sin}=Math,mix=(a,b,t)=>a+(b-a)*t
const COLD=[1.02,1,.95],mul=(c,k)=>c.map(v=>v*k)

// ── Hay ──────────────────────────────────────────────────────────────
// A blade that lies on something: a straw with three sides, bent once, that
// runs out into a point.
function blade(put,x,y,z,a,l,k,r,rise=.004){
 const w=.0011+.0012*r(),c=cos(a),s=sin(a),b=(r()-.5)*.5,m=l*(.4+.2*r()),c2=cos(a+b),s2=sin(a+b),A=[x,y,z],B=[x+c*m,y+rise*(1+2*r()),z+s*m],C=[B[0]+c2*(l-m),y+rise*.3*r(),B[2]+s2*(l-m)],tube=p=>[[p[0]-s*w,p[1],p[2]+c*w],[p[0],p[1]+w*1.1,p[2]],[p[0]+s*w,p[1],p[2]-c*w]],p=tube(A),q=tube(B)
 for(let i=0;i<3;i++){const j=(i+1)%3;put.tri(p[i],q[j],p[j],k);put.tri(p[i],q[i],q[j],k);put.tri(q[i],C,q[j],k*.92)}put.tri(p[0],p[1],p[2],k)
}
// What is left of a load of hay: a low heap, highest at the wall, thin at its
// rim, with blades that stand out of it.
function hay(put,cx,cz,y,rx,rz,h,n,k=TONE.larch*1.25){
 const r=dice(n),N=22,M=7,rings=[],off=r()*9,up=(x,z)=>.5*sin(x*17+off)*sin(z*15-off)+.5*sin(x*31-z*27+off)
 for(let i=0;i<=M;i++){const f=1-i/M;rings.push(Array.from({length:N},(_,j)=>{const a=j/N*2*PI,e=f*(1+.16*sin(a*3+off)+.1*sin(a*5-off)),x=cx+cos(a)*rx*e,z=cz+sin(a)*rz*e,q=1-f;return [x,i?y+h*(q*(2-q))*(1+.22*up(x,z))-.004:y-.03,z,k*mix(.7,1.08,q)*(.9+.2*r())]}))}
 put.skin(SKIN.hay,[1,0,.2],[r(),r()]);hull(put,rings,{skin(){},round:true})
 for(let i=0;i<26+rx*rz*520;i++){const a=r()*2*PI,f=Math.sqrt(r())*1.18,x=cx+cos(a)*rx*f,z=cz+sin(a)*rz*f,q=max(0,1-f),H=h*(q*(2-q));blade(put,x,y+H*(.95+.1*r())+.003,z,r()*7,.07+.16*r(),k*(.75+.7*r()),r,.006+.02*q)}
}
// Single blades that the draught has carried over a floor, thicker where they
// were trodden in and along the walls.
function strewn(put,[x0,z0,x1,z1],y,count,n,to=null,k=TONE.larch*1.2){
 const r=dice(n);put.skin(SKIN.hay,[1,0,.2],[r(),r()])
 for(let i=0;i<count;i++){let x=mix(x0,x1,r()),z=mix(z0,z1,r());const e=r();if(to&&e<.55){const a=r()*2*PI,d=r()*r()*to[2];x=max(x0+.05,min(x1-.05,to[0]+cos(a)*d));z=max(z0+.05,min(z1-.05,to[1]+sin(a)*d))}else if(e>.8){if(r()<.5)x=r()<.5?x0+.03+.07*r():x1-.03-.07*r();else z=r()<.5?z0+.03+.07*r():z1-.03-.07*r()}
  blade(put,x,y+.0025,z,r()*7,.05+.17*r(),k*(.6+.8*r()),r,.003)}
}

// ── The manger ───────────────────────────────────────────────────────
// Boards on posts along the wall. Necks have worn its rim into waves, and it
// shines there. Over it hangs the rack for the hay.
function manger(put,x0,z0,z1,y,top){
 const L=z1-z0,D=.52,K=TONE.larch,rub=s=>.05*max(0,sin((s/L*2.5-.25)*2*PI))**1.5,x1=x0+D
 // Front, leaning out a little, and what lies behind it.
 plank(put,(s,w,h)=>[x1-.045+h+w*.16,top-.3+w,z0+s],L,.3,.036,{n:3,tone:K*1.05,layer:SKIN.brown,bevel:.006,step:.11,dust:.25,shade:(s,w,h)=>w>.2?1+3.2*rub(s)*8*(w-.2):.72+w})
 for(const [i,x] of [x0+.02,x0+D*.36,x0+D*.66].entries())plank(put,(s,w,h)=>[x+w,top-.315+h,z0+.006+s],L-.014,D*.32-.006,.03,{n:11+i,tone:K*.7,layer:SKIN.brown,step:.4,dust:.3})
 plank(put,(s,w,h)=>[x0+.032-h,top-.29+w,z0+s],L,.4,.026,{n:15,tone:K*.8,layer:SKIN.brown,step:.4,dust:.2})
 for(const [i,z] of [z0-.012,z1-.02,(z0+z1)/2-.014].entries())plank(put,(s,w,h)=>[x0+.03+s,top-.3+w,z+h],D-.05+(i===2?-.03:.05),i===2?.2:.31,.032,{n:21+i,tone:K*.95,layer:SKIN.brown,bevel:.005,step:.2,dust:.25})
 // The worn rim: a pole on the front, thinner where a neck lay.
 {const r=dice(9),N=22,rings=[];for(let i=0;i<=N;i++){const s=i/N*(L+.08)-.04,d=rub(s),q=.03-.012*d/.05;rings.push(Array.from({length:8},(_,j)=>{const a=(j+.5)/8*2*PI;return [x1+.004+cos(a)*q,top+.012-d*.62+sin(a)*q*1.1,z0+s,K*(1.15+9*d)*(.94+.1*r())]}))}
  put.skin(SKIN.brown,[0,0,1],[.2,.5]);hull(put,rings,{skin(){},round:true})}
 for(const [i,z] of [z0+.1,(z0+z1)/2+.06,z1-.1].entries())log(put,[x1-.1,y-.04,z],[x1-.1,top-.312,z],.052,{n:31+i,up:[1,0,0],tone:K*.8,layer:SKIN.brown,square:.7,sag:0,step:.25})
 log(put,[x1-.12,top-.35,z0-.04],[x1-.12,top-.35,z1+.04],.036,{n:37,tone:K*.75,layer:SKIN.brown,square:.8,sag:0})
 // Two rings with what is left of a chain.
 for(const [i,z] of [z0+.52,z1-.55].entries()){
  const at=[x1+.03,top-.16,z],ring=(c,R,tilt,k=.0052)=>rod(put,Array.from({length:15},(_,i)=>{const a=i/14*2*PI;return [c[0]+sin(tilt)*cos(a)*R*.3+.004,c[1]+cos(a)*R,c[2]+sin(a)*R*(tilt>1?.35:1)]}),k,TONE.iron*1.25,{closed:true})
  nail(put,(a,b,h)=>[at[0]-.012+h,at[1]+.042+b,at[2]+a],0,0,0,.014,TONE.iron);ring([at[0],at[1],at[2]],.04,.2)
  if(!i)for(let j=0;j<7;j++)ring([at[0]+.006,at[1]-.058-j*.034,at[2]+.002*(j%2)],.021,j%2?1.4:0,.0034)}
 hay(put,x0+D*.5,(z0+z1)/2+.32,top-.29,D*.42,.5,.1,41);strewn(put,[x0+.05,z0+.05,x1-.06,z1-.05],top-.282,46,43)
 // The rack: a rail below at the wall, one above that stands off, and rungs.
 const y0=top+.32,y1=top+.92,lean=.34;log(put,[x0+.05,y0,z0+.02],[x0+.05,y0,z1-.02],.028,{n:51,tone:K*.8,layer:SKIN.brown,bend:.01});log(put,[x0+lean,y1,z0-.02],[x0+lean,y1,z1+.02],.031,{n:53,tone:K*.85,layer:SKIN.brown,bend:.012})
 for(let i=0,z=z0+.09;z<z1-.05;i++,z+=.135)if(i!==4&&i!==9)log(put,[x0+.052,y0,z],[x0+lean,y1,z+.012*sin(i*2.7)],.0125,{n:61+i,up:[0,0,1],tone:K*(.85+.25*sin(i*1.9)**2),layer:SKIN.brown,bend:.004,sag:.003,step:.2})
 for(const z of [z0+.16,z1-.18])rod(put,[[x0+lean,y1+.03,z],[x0+lean*.6,y1+.17,z],[x0-.05,y1+.33,z+.01]],.006,TONE.iron)
 {const r=dice(77);put.skin(SKIN.hay,[1,0,.2],[.4,.2]);for(let i=0;i<70;i++){const z=mix(z0+.2,z1-.3,r()),f=r()*.5;blade(put,mix(x0+.06,x0+lean,f),mix(y0,y1,f)+.03,z,r()*7,.1+.18*r(),TONE.larch*(.7+.8*r()),r,-.03*r())}}
}

// ── The chest ────────────────────────────────────────────────────────
// Where somebody kept bread and flour from the mice. The lid is one board,
// hollow from sitting, and it does not quite close any more.
function chest(put,[cx,cz],y,turn){
 const L=1.04,D=.46,H=.5,c=cos(turn),s=sin(turn),K=TONE.larch,W=(u,h,v)=>[cx+(u*c-v*s),y+h,cz+(u*s+v*c)],f=.055
 const side=(a,b,n,k=1)=>plank(put,a,...b,{n,tone:K*k,layer:SKIN.brown,bevel:.004,step:.2,dust:.3,shade:(s,w)=>.82+.3*min(1,w/.2)})
 for(const [i,h,w] of [[0,f,.2],[1,f+.204,H-f-.236]]){side((a,b,t)=>W(a-L/2,h+b,D/2-.028+t),[L,w,.028],3+i);side((a,b,t)=>W(L/2-a,h+b,-D/2+.028-t),[L,w,.028],7+i,.8);for(const e of [-1,1])side((a,b,t)=>W(e*(L/2-.004)-e*.028+e*t,h+b+.0025,e*(D/2-.03-a)),[D-.06,w,.028],11+i+e,.9)}
 side((a,b,t)=>W(a-L/2+.03,f+.004+t,b-D/2+.03),[L-.06,D-.06,.022],17,.5)
 for(const e of [-1,1])for(const g of [-1,1])plank(put,(a,b,t)=>W(e*(L/2-.041)+b-.034,a-.004,g*(D/2-.038)+t-.034),f+.06,.068,.068,{n:21+e+g*3,tone:K*.7,layer:SKIN.brown,bevel:.006,step:.2})
 // The lid, a finger open at one corner.
 const lift=(u,v)=>H-.03+.006+.012*(v/D+.5)*(1+u/L);plank(put,(a,b,t)=>W(a-L/2-.03,lift(a-L/2,b-D/2)+t,b-D/2-.025),L+.06,D+.055,.03,{n:31,tone:K*1.15,layer:SKIN.brown,bevel:.006,step:.13,dust:.45,wear:(a,b)=>.006*sin(PI*min(1,max(0,a/(L+.06))))**2*sin(PI*min(1,max(0,b/(D+.055)))),shade:(a,b)=>.88+.34*sin(PI*min(1,max(0,a/(L+.06))))**2})
 for(const u of [-.29,.29]){strap(put,(a,b,t)=>W(u+b,lift(u,-D/2+a)+.0298+t-.0045*sin(PI*min(1,a/D)),-D/2-.02+a),D*.82,.036,.0045,TONE.iron,u>0?5:6)}
 // Hasp and staple, without a lock.
 plank(put,(a,b,t)=>W(-.017+b,H-.012-a,D/2+.0315+t),.12,.034,.0036,{n:41,tone:TONE.iron*1.1,layer:SKIN.iron,bevel:.001,step:.05});rod(put,[[-.011,0],[-.011,.018],[0,.024],[.011,.018],[.011,0]].map(([u,v])=>W(u,H-.096,D/2+.026+v)),.0034,TONE.iron*1.4)
 for(const u of [-L/2+.05,L/2-.05])for(const h of [f+.05,f+.15,f+.25,f+.36])nail(put,(a,b,t)=>W(a+u,h+b,D/2+t),.004*sin(h*60),0,-.0004,.0058,TONE.iron)
}

// ── A sack on a peg ──────────────────────────────────────────────────
// Jute, half full of something that has long been eaten by the mice. It has
// taken the form of the wall it leans on.
function sack(put,at,[nx,nz],drop=.74){
 const r=dice(17),N=26,k=TONE.larch*1.35,rx=nz,rz=-nx,rings=[],[X,Y,Z]=at
 // From the bottom to the knot and out into the frill: height, half width, half
 // depth, and how far the folds go in.
 const form=[[0,.05,.03,0],[.004,.12,.062,0],[.03,.172,.098,.02],[.09,.194,.12,.02],[.19,.198,.122,.03],[.31,.176,.104,.06],[.42,.14,.078,.12],[.52,.094,.055,.22],[.6,.05,.037,.3],[.635,.03,.028,.26],[.655,.032,.03,.26],[.69,.055,.042,.34],[.73,.076,.05,.4],[.742,.07,.045,.4],[.715,.05,.034,.3],[.68,.02,.016,0]]
 // The last two are the inside of the frill.
 for(const [n,[h,w,d,fold]] of form.entries())rings.push(Array.from({length:N},(_,i)=>{const a=i/N*2*PI,c=cos(a),s=sin(a),e=1-fold*(.5+.5*sin(a*7+h*3+.6*sin(a*2)))+.02*sin(a*3+h*21),u=Math.sign(c)*abs(c)**.8*w*e+.012*sin(h*9),v=max(-d*.55,s*d*e),o=d*.55+(n>13?.019:.012);return [X+rx*u+nx*(o+v),Y-drop+h*drop/.74,Z+rz*u+nz*(o+v),k*(.72+.5*(s*.5+.5))*(1-.35*fold)*(h<.05?.8:1)*(.95+.1*r())]}))
 put.skin(SKIN.sack,[0,1,0],[.1,.3]);hull(put,rings,{skin(){},round:true})
 // The cord round its neck, twice, and up to the peg.
 const o=.028,neck=Y-drop+.645*drop/.74;for(const j of [0,1])rod(put,Array.from({length:17},(_,i)=>{const a=i/16*2*PI;return [X+rx*cos(a)*.034+nx*(o+sin(a)*.031),neck+j*.009-.004,Z+rz*cos(a)*.034+nz*(o+sin(a)*.031)]}),.0046,k*.8,{layer:SKIN.sack,closed:true})
 rod(put,[[.03,.645],[.022,.7],[.008,.76],[0,.785],[-.01,.76],[-.028,.7],[-.032,.65]].map(([u,h])=>[X+rx*u+nx*(o+.012),Y-drop+h*drop/.74,Z+rz*u+nz*(o+.012)]),.0042,k*.8,{layer:SKIN.sack})
}
// A peg of wood in a joint of the wall: it points up a little and is pale where
// things have hung on it.
function peg(put,[x,y,z],[nx,nz],n,l=.13){const r=dice(n),s=(r()-.5)*.3;log(put,[x-nx*.05,y-.012,z-nz*.05],[x+nx*l-nz*s*l,y+.022,z+nz*l+nx*s*l],.0135,{n,tone:TONE.larch*1.35,layer:SKIN.brown,square:.2,sag:0,bend:.002,taper:-.12,step:.05})}
// An iron hook that was driven into a beam or a wall.
function hook(put,[x,y,z],[nx,nz],k=TONE.iron*1.3,s=1){rod(put,[[-.03,.03],[.012,.03],[.03,.022],[.036,-.004],[.036,-.04],[.044,-.06],[.062,-.064],[.076,-.05],[.078,-.034]].map(([u,h])=>[x+nx*u*s,y+h*s,z+nz*u*s]),.0052*s,k,{taper:.3})}
// Old rope in a coil over a peg.
function coil(put,[x,y,z],[nx,nz],n){
 const r=dice(n),rx=nz,rz=-nx,pts=[];for(let i=0;i<=120;i++){const a=i/20*2*PI,t=i/120,w=.088+.012*sin(t*17+n),h=.17+.016*sin(t*13);pts.push([x+rx*sin(a)*w+nx*(.03+.05*t+.006*sin(a*2+t*9)),y-h+cos(a)*h+.012,z+rz*sin(a)*w+nz*(.03+.05*t+.006*sin(a*2+t*9))])}
 rod(put,pts,.0072,TONE.larch*1.2,{layer:SKIN.sack,sides:6})
}

// ── A shelf ──────────────────────────────────────────────────────────
// One board on two pegs in the wall. On it a jar of grey stoneware with a rag
// over it, a glass that somebody turned over, and the stump of a candle.
function shelf(put,[x,y,z],[nx,nz],L){
 const rx=nz,rz=-nx,at=(u,h,v)=>[x+rx*u+nx*v,y+h,z+rz*u+nz*v],glaze=(u,v,form,c,n=20)=>{put.skin(SKIN.iron,[0,1,0],[.3,.6],undefined,0,0);hull(put,form.map(([h,w,k=1,wob=0])=>Array.from({length:n},(_,i)=>{const a=i/n*2*PI,q=w*(1+wob*sin(a*5+h*40));return [...at(u+cos(a)*q,h,v+sin(a)*q),mul(c,k)]})),{skin(){},round:true})}
 for(const u of [-L/2+.12,L/2-.14])log(put,at(u,-.02,-.08),at(u+.006,-.016,.175),.017,{n:7+u*9|0,tone:TONE.larch,layer:SKIN.brown,square:.4,sag:0,bend:.002,step:.09})
 plank(put,(a,b,h)=>at(a-L/2,h,b+.012),L,.19,.024,{n:71,tone:TONE.larch*1.05,layer:SKIN.brown,bevel:.004,step:.16,rag:.006,dust:.35,cup:.002})
 const t=.0238
 glaze(-L*.24,.105,[[t,.05,.6],[t+.004,.058,.8],[t+.03,.064,.95],[t+.09,.066],[t+.125,.06],[t+.14,.047,.9],[t+.146,.044,.7],[t+.156,.05,1.1],[t+.162,.049,1.15]],mul([.98,1,1.03],.2))
 // The rag, tied on with string: it stands out below like a skirt.
 glaze(-L*.24,.105,[[t+.134,.0535,.55,.02],[t+.122,.064,.9,.14],[t+.121,.066,1,.16],[t+.14,.0545,.8,.05],[t+.152,.0515,.9,.03],[t+.166,.05,1.05,.02],[t+.17,.03,1.1],[t+.1705,.004,1.1]],mul([1.06,1,.86],.3),30)
 rod(put,Array.from({length:21},(_,i)=>{const a=i/20*2*PI;return at(-L*.24+cos(a)*.0545,t+.144,.105+sin(a)*.0545)}),.0022,.12,{layer:SKIN.sack,sides:5,closed:true})
 glaze(L*.02,.085,[[t,.034,.8],[t+.004,.0365],[t+.06,.031,.95],[t+.088,.028,1.1],[t+.092,.024,1.2],[t+.0935,.004,1.1]],mul([.93,1.02,1],.075),18)
 // A candle in its own wax.
 glaze(L*.27,.1,[[t,.04,.7],[t+.003,.043,.9],[t+.009,.036,1],[t+.008,.02,.8],[t+.02,.0155,1.02],[t+.046,.0145,1.05],[t+.05,.011,1],[t+.045,.004,.7]],mul([1.1,1,.78],.42),16);rod(put,[at(L*.27,t+.044,.1),at(L*.27+.002,t+.056,.101)],.0011,.015,{sides:5})
}

// ── The cold hearth ──────────────────────────────────────────────────
// A slab on the boards, black in its middle, a few charred ends in the ash, and
// over it the chain where the pot hung.
function hearth(put,[x,z],y,top){
 const r=dice(5);flag(put,[[-.4,-.33],[0,-.36],[.38,-.32],[.42,.02],[.39,.32],[.03,.35],[-.37,.33],[-.41,0]].map(([u,v])=>[x+u,y+.062,z+v]),.058,{n:91,tone:.55,round:.014})
 const N=20,ash=(f,h,k)=>Array.from({length:N},(_,i)=>{const a=i/N*2*PI,e=f*(1+.2*sin(a*3+1)+.1*sin(a*7));return [x+cos(a)*.27*e,y+.06+h*(1+.4*sin(a*5+f*9)),z+sin(a)*.22*e,[k*1.02,k,k*.97]]});put.skin(SKIN.lime,[1,0,0],[.2,.2]);hull(put,[ash(1,-.004,.035),ash(.96,.004,.05),ash(.8,.01,.1),ash(.5,.017,.15),ash(.2,.021,.11)],{skin(){},round:true})
 for(const [i,[u,v,a,l]] of [[-.07,.05,.35,.15],[.055,-.01,.75,.1],[.11,-.07,1.9,.035],[-.1,-.06,2.4,.03],[.0,.105,.1,.028],[.14,.06,2.8,.03]].entries())log(put,[x+u-cos(a)*l/2,y+.09+i*.006,z+v-sin(a)*l/2],[x+u+cos(a)*l/2,y+.094,z+v+sin(a)*l/2],.017,{n:95+i,tone:TONE.black*.55,layer:SKIN.black,rough:.3,sag:0,step:.05,taper:.35})
 // Links, each turned against the last, and a hook that could be hung higher.
 const low=y+1.05,n=Math.floor((top-low)/.047);for(let i=0;i<n;i++){const c=top-.03-i*.047,q=i%2;rod(put,Array.from({length:11},(_,j)=>{const a=j/10*2*PI;return [x+(q?0:sin(a)*.013),c+cos(a)*.03,z+(q?sin(a)*.013:0)]}),.0038,TONE.iron*.8,{sides:5,closed:true})}
 hook(put,[x-.036,low-.01,z],[1,0],TONE.iron,1.5)
}

// ── Cobwebs ──────────────────────────────────────────────────────────
// A web in a corner: three points where it is made fast, or more, and between
// them it hangs. Every corner says where on the picture it lies.
export function web(put,pts,sag=.05,n=1,size=.55){
 const r=dice(n),m=[0,1,2].map(i=>pts.reduce((s,p)=>s+p[i]/pts.length,0)),u0=r(),v0=r(),turn=r()*6;m[1]-=sag
 const N=pts.length,mid=pts.map((p,i)=>{const q=pts[(i+1)%N];return [0,1,2].map(j=>(p[j]+q[j])/2+(m[j]-(p[j]+q[j])/2)*.17)}),line=pts.flatMap((p,i)=>[p,mid[i]]),e=[0,1,2].map(j=>pts[1][j]-pts[0][j]),l=hypot(...e),E=e.map(v=>v/l)
 // Flat as it lies in the hand, whatever way it hangs.
 const g=[0,1,2].map(j=>pts[2][j]-pts[0][j]),d=g[0]*E[0]+g[1]*E[1]+g[2]*E[2],o=g.map((v,j)=>v-d*E[j]),k=hypot(...o)||1,F=o.map(v=>v/k),uv=p=>{const a=[p[0]-m[0],p[1]-m[1],p[2]-m[2]],x=(a[0]*E[0]+a[1]*E[1]+a[2]*E[2])/size,y=(a[0]*F[0]+a[1]*F[1]+a[2]*F[2])/size;return [u0+x*cos(turn)-y*sin(turn),v0+x*sin(turn)+y*cos(turn)]}
 for(let i=0;i<line.length;i++){const a=line[i],b=line[(i+1)%line.length],h=[a,b].map(p=>[0,1,2].map(j=>(p[j]+m[j])/2-(j===1?sag*.18:0)));put(a,b,h[1],uv);put(a,h[1],h[0],uv);put(h[0],h[1],m,uv)}
}

// ── Where it all is ──────────────────────────────────────────────────
const thing=(plan,n)=>plan.site?.things?.find(t=>t.thing===n)
// Whether a room is still as it was found.
const old=(plan,home,room)=>{const c=plan[home],f=found[home],a=c.rooms?.[room],b=f.rooms[room];return !!a&&c.floors[a.level]===f.floors[b.level]&&a.floor===b.floor&&a.inside===b.inside&&JSON.stringify(a.box)===JSON.stringify(b.box)&&!a.gap&&!c.fires?.length}
const free=(plan,home,ids)=>ids.every(id=>JSON.stringify(plan[home].open[id])===JSON.stringify(found[home].open[id]))
export function* rests(plan){
 // One sinks into hay, so it carries nobody.
 const F=plan.faggio,S=plan.sole,row=(name,home,key,cut,way)=>({name,key:[home,key],group:'Grey '+home,surface:'wood',solid:!/^Hay/.test(name),cut,way})
 if(F.floors?.length){
  const [down,up]=F.floors,m=thing(plan,'manger'),k=thing(plan,'chest')
  if(m&&old(plan,'faggio','down')){const [x,z]=m.at,x0=F.box[0]+F.wall;yield row('Manger','faggio',m,put=>manger(put,x0,z-.95,z+.95,down,m.y),()=>[[x0,z-.97,x0+.56,z+.97,down-.3,m.y+.03]])
   yield row('Hay below','faggio',m,put=>{hay(put,x0+.9,z+1.25,down,.5,.3,.09,45);strewn(put,F.rooms.down.box,down,150,47,[x0+.7,z,1.3])})
   yield row('Hooks below','faggio',0,put=>{const x=F.box[2]-F.wall;hook(put,[x,-1.25,-4.0],[-1,0]);hook(put,[x,-1.3,-4.35],[-1,0]);peg(put,[x,-1.22,-3.4],[-1,0],5);coil(put,[x,-1.215,-3.4],[-1,0],6)})}
  if(old(plan,'faggio','up')){
   if(k)yield row('Chest','faggio',k,put=>chest(put,k.at,up,PI/2-.14),()=>{const [x,z]=k.at;return [[x-.29,z-.53,x+.29,z+.53,up,up+.51]]})
   const hill=F.box[3]-F.wall,valley=F.box[1]+F.wall,wood=F.box[0]+F.wall,pass=F.box[2]-F.wall;if(free(plan,'faggio',['F.hill.hatch','F.valley.eye']))yield row('Shelf and sack','faggio',[F.box],put=>{
    shelf(put,[-6.62,up+1.22,hill],[0,-1],.82);peg(put,[-5.68,up+1.42,valley],[0,1],3,.1);sack(put,[-5.68,up+1.425,valley],[0,1]);peg(put,[-6.08,up+1.4,valley],[0,1],8)
    hook(put,[pass,up+1.62,-3.02],[-1,0]);hearth(put,HEARTH,up,F.eave+Math.tan(F.pitch*PI/180)*(HEARTH[1]-F.box[1])-.2);},()=>[[HEARTH[0]-.37,HEARTH[1]-.31,HEARTH[0]+.37,HEARTH[1]+.31,up-.1,up+.062]])
   yield row('Hay in the small room','faggio',0,put=>strewn(put,F.rooms.up.box,up,110,51,[-5.6,-4,1.4]))}
 }
 if(S.floors?.length){
  const [low,up]=S.floors,x0=S.box[0]+S.wall,x1=S.box[2]-S.wall,z1=S.box[3]-S.wall
  if(old(plan,'sole','hill')&&free(plan,'sole',['S.hill.hay'])){
   yield row('Hay in the hill room','sole',[S.box],put=>{hay(put,x1-.42,z1-.36,up,.5,.42,.16,61);hay(put,x0+.3,z1-.22,up,.3,.24,.06,63);strewn(put,S.rooms.hill.box,up,200,65,[x1-.6,z1-.6,1.9])})
   yield row('Rail and pegs','sole',[S.box],put=>{
   for(const [i,z] of [-3.02,-3.3,-3.62,-3.9].entries())peg(put,[x0,up+1.5+.012*(i%2),z],[1,0],71+i)
   coil(put,[x0,up+1.512,-3.3],[1,0],75);hook(put,[x1,up+1.5,-1.3],[-1,0]);hook(put,[x1,up+1.52,-1.62],[-1,0])
   // What once held the hay away from the way to the door: a rail on two posts.
   log(put,[x1-1.02,up-.01,z1-.06],[x1-1.02,up+.92,z1-.06],.04,{n:81,up:[1,0,0],tone:TONE.larch,layer:SKIN.brown,square:.6,sag:0,step:.25});log(put,[x1-1.0,up-.01,z1-1.25],[x1-1.0,up+.9,z1-1.25],.042,{n:82,up:[1,0,0],tone:TONE.larch,layer:SKIN.brown,square:.6,sag:0,step:.25});log(put,[x1-1.05,up+.74,z1-.03],[x1-1.02,up+.71,z1-1.36],.03,{n:83,tone:TONE.larch*1.2,layer:SKIN.brown,bend:.012,step:.3})
  },()=>[[x1-1.07,z1-1.3,x1-.96,z1-.02,up,up+.9]])}
  if(old(plan,'sole','deep')){
   yield row('Hay in the stall','sole',0,put=>{hay(put,x1-.75,-1.3,low,.62,.5,.07,95,TONE.larch*.85);strewn(put,S.rooms.deep.box,low,130,97,[x1-.8,-1.4,1.8],TONE.larch*.9)})
   yield row('Old stall','sole',0,put=>{
   // Two posts and a rail where a cow stood, and her straw.
   const z=-2;log(put,[x1-.12,low-.05,z],[x1-.12,low+2.12,z],.07,{n:91,up:[1,0,0],tone:TONE.larch*.8,layer:SKIN.brown,square:.5,sag:0});log(put,[x1-1.5,low-.05,z],[x1-1.5,low+2.12,z],.075,{n:92,up:[1,0,0],tone:TONE.larch*.8,layer:SKIN.brown,square:.5,sag:0});for(const [i,h] of [.55,.98].entries())log(put,[x1-1.56,low+h,z+.02],[x1-.02,low+h-.03,z-.01],.042,{n:93+i,tone:TONE.larch*.9,layer:SKIN.brown,bend:.015,step:.3})
   hook(put,[x0,low+1.45,-2.9],[1,0]);hook(put,[x1-1.42,low+1.4,z],[1,0])
  },()=>[[x1-1.57,-2.08,x1,-1.92,low,low+1.02]])}
 }
}
const wallTop=c=>c.eave+Math.tan(c.pitch*PI/180)*(c.box[3]-c.box[1])/2
// Where the spiders sit: under the roof, in the corners and in the windows.
export function webs(plan,home){
 const c=plan[home];if(!c.floors?.length||c.fires?.length)return []
 const w=c.wall,[a,b,p,q]=[c.box[0]+w,c.box[1]+w,c.box[2]-w,c.box[3]-w],out=[],t=Math.tan(c.pitch*PI/180),x=c.ridge==='x',head=v=>c.eave+t*(x?min(v-c.box[1],c.box[3]-v):min(v-c.box[0],c.box[2]-v)),seed=home==='sole'?301:77
 // In the corners between two walls and the roof.
 for(const [X,sx] of [[a,1],[p,-1]])for(const [Z,sz] of [[b,1],[q,-1]]){const r=dice(seed+(sx>0?7:0)+(sz>0?13:0)),y=head(x?Z:X)-.14,l=.3+.4*r(),m=.3+.35*r(),d=.3+.4*r();out.push([[[X+sx*.012,y-d,Z+sz*.012],[X+sx*l,y-.02+(x?0:t*l*.8),Z+sz*.012],[X+sx*.012,y-.02+(x?t*m*.8:0),Z+sz*m]],.03,r()*999|0])}
 for(const [id,o] of Object.entries(c.open))if(o.leaf==='hole'&&!Array.isArray(o.at)&&JSON.stringify(o)===JSON.stringify(found[home].open[id]?.leaf==='hole'?found[home].open[id]:null)&&o.size[1]<1){
  const r=dice(seed+id.length*37+id.charCodeAt(2)*5+id.charCodeAt(id.length-1)),n=id.split('.')[1],along=n==='pass'||n==='field'||n==='wood',d=.2,at=(u,y,e)=>n==='hill'?[u,y,c.box[3]-e]:n==='valley'?[u,y,c.box[1]+e]:n==='wood'||n==='pass'&&home==='sole'?[c.box[0]+e,y,u]:[c.box[2]-e,y,u],[W,H]=o.size,T=o.sill+H
  out.push([[at(o.at-W/2+.004,T-.02,d),at(o.at-W/2+W*.72,T-.004,d+.03),at(o.at-W/2+.004,T-H*.62,d+.02)],.015,r()*999|0]);if(along||W>.3)out.push([[at(o.at+W/2-.004,o.sill+.01,d+.06),at(o.at+W/2-.004,o.sill+H*.5,d+.05),at(o.at+W/2-W*.4,o.sill+.006,d+.08)],.01,r()*999|0])}
 // From the ridge beam down to the gables.
 const mid=x?(c.box[1]+c.box[3])/2:(c.box[0]+c.box[2])/2,Y=wallTop(c)-.3;for(const [E,s] of x?[[a,1],[p,-1]]:[[b,1],[q,-1]]){const r=dice(seed+(s>0?51:53)),P=(u,y,v)=>x?[E+s*u,y,mid+v]:[mid+v,y,E+s*u];out.push([[P(.012,Y-.42,.05),P(.5+.2*r(),Y-.02,.02),P(.012,Y-.16,-.42)],.05,r()*999|0])}
 return out
}
// The numbers of all webs of a cabin for the card.
export function spin(list){
 const p=[],n=[],c=[],g=[];for(const [pts,sag,seed,size] of list)web((a,b,d,uv)=>{
  const u=[0,1,2].map(j=>b[j]-a[j]),v=[0,1,2].map(j=>d[j]-a[j]),m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...m)||1;for(const q of [a,b,d]){p.push(...q);n.push(m[0]/l,m[1]/l,m[2]/l);c.push(.5,.5,.48);g.push(...uv(q),SKIN.web,1)}},pts,sag,seed,size)
 return {position:new Float32Array(p),normal:new Float32Array(n),color:new Float32Array(c),grain:new Float32Array(g)}
}

// ── Old lime ─────────────────────────────────────────────────────────
// Once a wall was limed. The rain has left islands of it, thickest under the
// eave: a skin that lies over stones and joints, and ends in a broken edge.
// P(u,y,d) is the frame of the wall, d into it. No lime lies over an opening.
export function islands(put,P,spots,open,n,head=()=>9){
 const r=dice(n),E=.023,own=p=>p[3];put.skin(SKIN.lime,[0,1,0],[r(),r()])
 for(const [cu,cy,ru,ry] of spots){
  const f=[r()*9,r()*9,r()*9],mask=(u,y)=>{const x=(u-cu)/ru,v=(y-cy)/ry;return 1-hypot(x,v)**2+.34*sin(u*9+f[0])*sin(y*11+f[1])+.2*sin(u*23+y*17+f[2])+.12*sin(u*37-y*31+f[0]+2*sin(y*13))}
  const N=Math.ceil(ru*2.8/E),M=Math.ceil(ry*2.8/E),at=[];for(let i=0;i<=N;i++){at.push([]);for(let j=0;j<=M;j++){const u=cu-ru*1.4+i*E+E*.3*(r()-.5),y=cy-ry*1.4+j*E+E*.3*(r()-.5);let k=mask(u,y);k=min(k,(head(u)-.05-y)*9);for(const [a,lo,b,hi] of open)k=min(k,max(a-u,u-b,lo-y,y-hi)*14)
   // Thin at its rim, where one sees the stones through it, and stained below.
   const h=min(.024,.17*max(0,k)-.013)+.004*sin(u*13+f[1])*sin(y*15+f[2]);at[i].push([...P(u,y,-h),.46*(k<.12?.62:1)*(.82+.16*sin(u*3+f[2])*sin(y*2.2+f[0])+.1*r()),k])}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const q=[at[i][j],at[i+1][j],at[i+1][j+1],at[i][j+1]];if(q.every(p=>p[4]<=0))continue;const O=P(0,0,0),X=P(1,0,0),Z=P(0,0,1),t=(X[0]-O[0])*(O[2]-Z[2])-(X[2]-O[2])*(O[0]-Z[0]);if(t>0){put.tri(q[0],q[1],q[2],own);put.tri(q[0],q[2],q[3],own)}else{put.tri(q[0],q[2],q[1],own);put.tri(q[0],q[3],q[2],own)}}
 }
}
