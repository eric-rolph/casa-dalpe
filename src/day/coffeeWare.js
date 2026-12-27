import * as T from 'three'
import {ware,skin,stuff} from '../ware.js'

// The shapes of the first morning, in metres, each about its own foot. They are
// looked at from a hand's breadth, so every edge is eased, every rim is rolled
// and nothing is as clean as on the day it was bought. All of them are cut on
// the bench of ware.js and wear its one skin.
const {abs,atan2,cos,floor,hypot,max,min,sin,sqrt,PI}=Math,TAU=PI*2,V=(...a)=>new T.Vector3(...a)
const {clamp,smoothstep,lerp}=T.MathUtils
export const OLD=['grey',{c:0x968c80,r:.86}],END=['cut',{c:0x7d7163,r:.88}],ALU=['steel',{c:0xc6c7c4,r:.36,m:.95}],BLACK=['horn',{c:0x17130f,r:.36}],CREAM=['cream',{c:0xddd4be,r:.2}],BLUE=['cream',{c:0x1f3f78,r:.24}]

// Each corner is smooth only with what lies nearly in the same plane, and a
// large face counts for more than the bevel beside it. So a facet stays flat to
// its edge, and the edge itself catches the light.
export function crease(g,angle=36){
 const s=g.index?g.toNonIndexed():g,p=s.attributes.position,n=p.count,out=new Float32Array(n*3),face=new Float32Array(n),at=new Map(),least=cos(angle*PI/180),a=V(),b=V(),c=V(),{cloth,wear}=g.userData,idx=g.index?.array
 for(let i=0;i<n;i+=3){
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);b.cross(c)
  for(let k=0;k<3;k++){face.set([b.x,b.y,b.z],0);out[i*3+k]=[b.x,b.y,b.z][k]
   const key=[0,1,2].map(j=>Math.round(p.array[(i+k)*3+j]*2e5)).join();let l=at.get(key);if(!l)at.set(key,l=[]);l.push(i)}
 }
 const nor=new Float32Array(n*3),f=i=>c.set(out[i*3],out[i*3+1],out[i*3+2])
 for(let i=0;i<n;i++){
  const own=i-i%3,key=[0,1,2].map(j=>Math.round(p.array[i*3+j]*2e5)).join();a.copy(f(own)).normalize();b.set(0,0,0)
  for(const o of at.get(key)){f(o);const l=c.length();if(l&&c.dot(a)>=least*l)b.add(c)}
  if(b.lengthSq())b.normalize();else b.copy(a);nor.set([b.x,b.y,b.z],i*3)
 }
 s.setAttribute('normal',new T.BufferAttribute(nor,3));for(const k of ['uv','uv1'])s.deleteAttribute(k)
 const pick=(l,m)=>{if(!l||!idx)return l;const o=[];for(const i of idx)if(m===1)o.push(l[i]);else o.push(l[i]);return o}
 s.userData={cloth:pick(cloth),wear:pick(wear,1)}
 return s
}
// Cast in a mould with flat sides: [distance of the side, height, wear, round].
// Where round is 1 the ring is a circle. bend(p) may pull points out of line.
export function facets(path,{sides=8,ease=.13,flat=[-1,-.62,-.3,0,.3,.62,1],bend,angle=30,turn=0}={}){
 const dirs=[],w=PI/sides*(1-ease),pos=[],wear=[],cloth=[],idx=[],p=V();for(let s=0;s<sides;s++)for(const f of flat)dirs.push([s*TAU/sides+turn,f*w])
 const n=dirs.length;let run=0
 path.forEach(([r,y,rub=0,round=0],j)=>{
  if(j)run+=hypot(r-path[j-1][0],y-path[j-1][1])
  for(let i=0;i<=n;i++){const [a,d]=dirs[i%n],q=lerp(r/cos(d),r,round),t=a+d;p.set(q*cos(t),y,q*sin(t));bend?.(p,r);pos.push(p.x,p.y,p.z);wear.push(rub);cloth.push([(i===n?TAU:t)*.03,run,r*.3])}
  if(j)for(let i=0;i<n;i++){const q=j*(n+1)+i,b=q-n-1;idx.push(b,q,b+1,b+1,q,q+1)}
 })
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.userData={wear,cloth};return crease(g,angle)
}
// A flat piece sawn or cut to an outline, with an eased edge.
const board=(shape,thick,{ease=.0014,holes=6}={})=>{const g=new T.ExtrudeGeometry(shape,{depth:thick-2*ease,bevelEnabled:true,bevelThickness:ease,bevelSize:ease,bevelOffset:-ease,bevelSegments:2,curveSegments:holes});g.translate(0,0,ease-thick/2);return crease(g,40)}
const oblong=(S,x,y,w,h,r)=>{S.moveTo(x-w/2+r,y-h/2);S.lineTo(x+w/2-r,y-h/2);S.absarc(x+w/2-r,y-h/2+r,r,-PI/2,0);S.lineTo(x+w/2,y+h/2-r);S.absarc(x+w/2-r,y+h/2-r,r,0,PI/2);S.lineTo(x-w/2+r,y+h/2);S.absarc(x-w/2+r,y+h/2-r,r,PI/2,PI);S.lineTo(x-w/2,y-h/2+r);S.absarc(x-w/2+r,y-h/2+r,r,PI,PI*1.5);return S}
const mesh=(b,name)=>{const m=b.mesh(name);m.name=name;m.castShadow=m.receiveShadow=true;return m}
export const part=(name,seed,make)=>{const b=ware(seed);make(b);return mesh(b,name)}

// How a board lay in the trunk. The rings run flat through the middle of its face
// and steep at its edges, and the saw was never quite in line with the trunk, so
// they part into long tongues instead of keeping step like corduroy.
const sawn=(g,h,k)=>{const p=g.attributes.position,out=[],f=1.55,far=.016+.012*sin(k*2.1),run=.034*sin(k*1.7+.6)+.02,dy=.012*sin(k*3.3);for(let i=0;i<p.count;i++){const x=p.getX(i);out.push([x,(p.getY(i)-h/2+dy)*f-.043+x*.03*sin(k*4.1),(p.getZ(i)+far+x*run)*f/1.35-.0156])}g.userData.cloth=out;return g}

// ── The crate ────────────────────────────────────────────────────────
export const CRATE={x:.45,y:.28,z:.32,wall:.024,floor:.02}
export function crate(){
 const {x,y,z}=CRATE,T1=.0115
 return part('Crate',41,b=>{
  // Weather and hands: darker towards the floor and in the corners, paler where
  // the wood was rubbed.
  const old=p=>{const low=clamp(p.y/y,0,1);return .74+.3*low**.7}
  const tones=[0x98978e,0x89887e,0xa3a298,0x828178,0x929085,0x9d9c92],tone=i=>['grey',{c:tones[(i*5+2)%6],r:.87}]
  // Slats of the long sides. No two are of the same width, and one has lost a
  // splinter at its corner.
  const rows=[[.006,.083],[.1,.077],[.189,.091]]
  for(const s of [-1,1])rows.forEach(([low,h],i)=>{
   const S=new T.Shape(),w=x-.0005*(i+1),lip=.0012*((i*7+s+3)%3-1)
   if(s>0&&i===2){S.moveTo(-w/2,0);S.lineTo(w/2,0);S.lineTo(w/2,h-.017);S.lineTo(w/2-.006,h-.0135);S.lineTo(w/2-.021,h-.0035);S.lineTo(w/2-.03,h);S.lineTo(-w/2,h)}
   else{S.moveTo(-w/2,0);S.lineTo(w/2,lip/2);S.lineTo(w/2,h);S.lineTo(-w/2,h-lip)}
   b.within({at:[0,low,s*(z/2-T1/2)]},()=>b.put(tone(i+(s>0?0:3)),sawn(board(S,T1),h,i*2+s),{along:'x',wear:p=>max(0,abs(p.x)-w/2+.02)*22+(i===2?smoothstep(p.y,h-.006,h)*.8:.12),shade:p=>old(V(0,p.y+low,0))*(1-.16*smoothstep(abs(p.x),w/2-.05,w/2))}))
  })
  // The ends go between the slats. The upper board has the hole for the hand,
  // worn round and pale.
  const e=z-2*T1-.0006
  for(const s of [-1,1])[[.006,.128],[.141,.139]].forEach(([low,h],i)=>{
   const S=new T.Shape();S.moveTo(-e/2,0);S.lineTo(e/2,0);S.lineTo(e/2,h-(i?.006:0));if(i)S.quadraticCurveTo(e/2-.02,h,e/2-.05,h);else S.lineTo(e/2,h);S.lineTo(-e/2+(i?.05:0),h);if(i)S.quadraticCurveTo(-e/2+.02,h,-e/2,h-.006)
   if(i)S.holes.push(oblong(new T.Path(),0,h-.05,.1,.031,.0154))
   b.within({at:[s*(x/2-.0085),low,0],rot:[0,PI/2,0]},()=>b.put(tone(i+(s>0?1:4)),sawn(board(S,.0165,{ease:.0021,holes:8}),h,i*2+s+9),{along:'x',wear:p=>i?max(smoothstep(-hypot(max(0,abs(p.x)-.034),(p.y-h+.05)*1.4),-.034,-.017)*.9,smoothstep(p.y,h-.007,h)*.75):.1,shade:p=>old(V(0,p.y+low,0))}))
  })
  // The floor, four boards that have shrunk apart, on two battens.
  let q=-e/2;[.078,.071,.08,.0645].forEach((w,i)=>{b.box(tone(i+2),[x-.036,.0105,w],{at:[.0004*i,.0148,q+w/2],r:.0016,shade:()=>.7});q+=w+.0011*(i+1)})
  for(const s of [-1,1])b.box(tone(2),[.03,.0095,e],{at:[s*.15,.0048,0],r:.002,shade:()=>.55})
  // Posts in the corners hold it all.
  for(const s of [-1,1])for(const t of [-1,1])b.box(tone(s+t+3),[.021,.243,.021],{at:[s*(x/2-.0275),.1415,t*(z/2-T1-.0108)],r:.002,shade:p=>.72+.25*clamp((p.y+.12)/.24,0,1)})
  // Dowels, end grain out, some of them standing a hair proud. Damp has drawn a
  // dark ring round each.
  let k=0
  const dowel=(at,rot,r=.0052)=>{const out=.0004+.0003*((k*13)%5),tilt=.05*sin(k*2.3);b.turn(END,[[r,-.003],[r,out-.0006,.5],[r*.72,out,.15],[0,out,.1]],{n:12,at,rot:[rot[0]+tilt,rot[1],rot[2]],shade:()=>.6+.06*((k*7)%6)});b.turn(['grey',{c:0x5d574f,r:.95}],[[r+.0006,.0001],[r-.0002,.0002]],{n:12,at,rot});k++}
  for(const s of [-1,1])for(const t of [-1,1])for(const [low,h] of rows)for(const o of [.24,.76])dowel([s*(x/2-.0275+.0035*(o>.5?1:-1)),low+h*o,t*z/2],[t*PI/2,0,0])
  for(const s of [-1,1])for(const t of [-1,1])for(const y1 of [.03,.104,.166,.252])dowel([s*(x/2-.0002),y1,t*(z/2-.0225)],[0,0,-s*PI/2])
 })
}
// The rays and whatever falls into it meet a floor and four walls.
export function crateShape(R){
 const {x,y,z,wall:w,floor:f}=CRATE,box=(a,b,c,p,q,r)=>R.ColliderDesc.cuboid(a/2,b/2,c/2).setTranslation(p,q,r)
 return [box(x,f,z,0,f/2,0),box(x,y,w*.55,0,y/2,z/2-w*.275),box(x,y,w*.55,0,y/2,-z/2+w*.275),box(w*.75,y,z,x/2-w*.375,y/2,0),box(w*.75,y,z,-x/2+w*.375,y/2,0)]
}
// Two planks over one half of it: a table wherever there is none. The battens
// below keep it from sliding.
export const BOARD={x:.196,y:.0245,z:.334,top:.0135}
export function lid(){
 const {x,y,z,top:t}=BOARD,h=y-t
 return part('Crate board',43,b=>{
  // Rings that wet cups have left, and the brown one of a moka.
  const marks=[[-.045,.07,.036,.8],[.03,.05,.037,.45],[-.02,-.075,.046,.6]],stain=(x0,z0)=>{let k=1;for(const [a,c,r,d] of marks){const f=abs(hypot(x0-a,z0-c)-r);k*=1-d*.5*(1-smoothstep(f,.0008,.0034))}return k}
  for(const [i,w] of [[-1,.1015],[1,.0925]]){
   const c=i<0?-x/2+w/2:x/2-w/2,g=new T.BoxGeometry(z,h,w,64,1,26),p=g.attributes.position,rub=[];for(let j=0;j<p.count;j++){const a=p.getX(j),q=p.getZ(j),top=p.getY(j)>0;let y1=p.getY(j);const edge=min(z/2-abs(a),w/2-abs(q));if(top)y1-=.0016*(1-smoothstep(edge,0,.003))-.0007*sin(a*9+i)*.6;p.setY(j,y1);rub.push(top?.5*(1-smoothstep(edge,0,.006))+.12:.2)}
   g.userData.wear=rub;b.within({at:[c,t+h/2,0],rot:[0,PI/2,0]},()=>b.put(['grey',{c:i<0?0x9e927f:0x958b7b,r:.82}],crease(g,30),{along:'x',shade:q=>(q.y>h/2-.004?stain(c+q.z,-q.x):.7)*(1-.14*smoothstep(abs(q.x),z/2-.03,z/2))}))
  }
  for(const s of [-1,1])b.box(OLD,[x-.022,t,.03],{at:[0,t/2,s*.108],r:.0022,shade:()=>.62})
  for(const s of [-1,1])for(const q of [-.062,-.026,.024,.064])b.turn(END,[[.0044,-.003],[.0044,0,.8],[.0034,.0005,.4],[0,.0005,.2]],{n:9,at:[q,y-.0009,s*.108],shade:()=>.72})
 })
}

// ── The moka ─────────────────────────────────────────────────────────
// Eight sides. The pot below is widest at its foot, the jug on it at its rim.
// The beak is drawn out of the side that looks along -x, the handle stands
// opposite. SEAT is where the jug begins, MOKA how high the whole is.
export const SEAT=.0645,MOKA={high:.1645,rim:.0785,lip:V(-.066,.0785,0),full:.17,valve:.04}
const grime=(p,n,c)=>{const k=smoothstep(p.y,0,.014),f=.62+.38*k;c.setRGB(c.r*f,c.g*(f*.985),c.b*(f*.95));return 1}
export function boiler(){
 return part('Moka base',51,b=>{
  const thread=[];for(let i=0;i<7;i++)thread.push([.02845,.0663+i*.0013,.35,1],[.0277,.06695+i*.0013,0,1])
  b.put(ALU,facets([[0,.0022],[.031,.0022,.2],[.0345,.0002,.7],[.0425,0,.8],[.0444,.0014,.7],[.0449,.0042,.35],[.0446,.0085,.1],[.0424,.024],[.0396,.043],[.0379,.0548,.1],[.0373,.0588,.55],[.036,.0607,.8,.1],[.0332,.0622,.3,.55],[.0304,.0631,.1,1],[.0288,.0645,.1,1],...thread,[.0284,.0757,.6,1],[.0276,.0764,.8,1],[.0262,.0764,.6,1],[.0256,.0757,.3,1],[.0256,.066,0,1],[.0262,.0635,0,1],[.034,.056,0,.4],[.039,.036],[.0422,.008],[.0405,.0045],[0,.004]],{angle:28}),{along:'y',shade:grime})
  // The valve, a brass nut in the side with a little nose. It must stay above
  // the water.
  b.within({at:[.0287,MOKA.valve,.0287],rot:[0,-PI/4,0]},()=>{b.put(['brass',{c:0xb98d45}],facets([[.0052,0],[.0052,.0022,.6],[.0046,.0032,.9],[.0032,.0033,.2,1],[.0030,.0058,.8,1],[.0022,.0066,.9,1],[0,.0066,.3,1]],{sides:6,flat:[-1,1]}),{rot:[0,0,-PI/2],along:'y'})})
 })
}
// The sieve: a deep dish with holes, and below it the pipe that the water comes
// up. Its rim lies on the rim of the pot.
export const SIEVE={r:.0245,deep:.0185,rim:.0769}
export function sieve(){
 return part('Moka sieve',52,b=>{
  const {r,deep:d}=SIEVE
  b.turn(ALU,[[.0277,.0004,.8],[.0277,.0012,.8],[r+.0008,.0013,.4],[r,.0006,.3],[r-.0004,-d+.002],[r-.002,-d+.0008],[0,-d+.0008]],{n:40})
  b.turn(ALU,[[.0038,-d],[.0038,-.0665,.2],[.0046,-.0665,.4],[.0052,-d-.009],[.009,-d-.0002],[r-.0006,-d,.4],[r+.0008,-d+.001],[r+.0008,-.0002],[.0277,.0004,.8]],{n:30})
  // Holes, as dark dots.
  for(let i=0;i<4;i++)for(let j=0,n=i?i*6:1;j<n;j++){const a=j/n*TAU+i*.4,q=i*.0062;b.turn('soot',[[.0008,.0001],[0,.0001]],{n:6,at:[cos(a)*q,-d+.00085,sin(a)*q]})}
 })
}
const beak=(from,far,to=MOKA.rim)=>p=>{if(p.x>=0)return;const s=clamp((p.y-from)/(to-from),0,1);if(!s)return;const w=max(0,1-abs(p.z)/(.0055+.0122*sqrt(s)));if(w)p.x-=far*s**1.55*w**1.12,p.y+=.0022*w*s**6}
const lips=beak(.034,.0245)
// Where the coffee runs when it boils over: under the whole lid, and down the
// middle of five of the eight sides. Whether jug or pot, which side, from and to
// which height, how wide, and when it sets out.
export const RUNS=[[0,4,.0735,.004,.0085,0],[0,3,.0756,.004,.0062,.08],[0,1,.0756,.004,.0072,.12],[0,2,.0756,.033,.0044,.32],[0,5,.0756,.021,.005,.2],[1,4,.0603,.003,.0115,.34],[1,3,.0603,.013,.0076,.44],[1,1,.0588,.0465,.0062,.5],[1,2,.0603,.029,.005,.62],[1,5,.0603,.024,.0066,.52]]
const SIDES=[[[.0044,.0341],[.0074,.0337],[.0092,.0326],[.0135,.0322],[.02,.0321],[.028,.0326],[.038,.0338],[.049,.0355],[.06,.0375],[.07,.0394],[.0776,.041]],[[.0014,.0444],[.0042,.0449],[.0085,.0446],[.024,.0424],[.043,.0396],[.0548,.0379],[.0588,.0373],[.0607,.036]]]
// A point on such a side, so far beside its middle.
export function onSide(which,side,y,aside,out,off=.00035){
 const l=SIDES[which],a=side*PI/4;let i=1;while(i<l.length-1&&l[i][0]<y)i++
 const r=lerp(l[i-1][1],l[i][1],clamp((y-l[i-1][0])/(l[i][0]-l[i-1][0]),0,1))+off;out.set(r*cos(a)-aside*sin(a),y,r*sin(a)+aside*cos(a));if(!which)lips(out);return out
}
export function jug(){
 return part('Moka jug',53,b=>{
  const bend=lips
  b.put(ALU,facets([[.0262,.0006,.2,1],[.0288,0,.5,1],[.0322,.0004,.7,.55],[.0338,.0018,.7],[.0341,.0044,.4],[.0337,.0074,.55],[.0326,.0092,.1],[.0322,.0135],[.0321,.02],[.0326,.028],[.0338,.038],[.0355,.049],[.0375,.06],[.0394,.07],[.0405,.0755,.35],[.041,.0776,.8],[.0407,.0788,.9],[.0397,.079,.8],[.0389,.0782,.5],[.0384,.0755,.1],[.0373,.07],[.0354,.06],[.0334,.049],[.0317,.038],[.0305,.028],[.0299,.02],[.029,.0155,0,.6],[.027,.0135,0,1],[0,.0135]],{bend}),{along:'y'})
  // Below it the plate with the holes, for whoever turns it over.
  b.turn(ALU,[[0,.0046],[.0262,.0046],[.0262,.0006]],{n:32});for(let i=0;i<4;i++)for(let j=0,n=i?i*6:1;j<n;j++){const a=j/n*TAU,q=i*.0066;b.turn('soot',[[0,.0044],[.0009,.0044]],{n:6,at:[cos(a)*q,0,sin(a)*q]})}
  // The pipe the coffee comes up, with its cap.
  b.turn(ALU,[[.0096,.0136],[.0086,.0165,.2],[.0068,.036],[.0058,.054,.3],[.0060,.0545,.6],[.0074,.0552,.8],[.0074,.0572,.8],[.0052,.0592,.6],[0,.0598,.3]],{n:20})
  for(const s of [-1,1])b.box('soot',[.0006,.0062,.0042],{at:[s*.00605,.0498,0],r:.0002})
  // The hinge and what carries the handle.
  b.box(ALU,[.0125,.0165,.0125],{at:[.0445,.0675,0],r:.0022});for(const s of [-1,1])b.box(ALU,[.0085,.0098,.0034],{at:[.0465,.0785,s*.0056],r:.0016});b.rod(['steel',{c:0x8f918f}],[.0472,.0803,-.0078],[.0472,.0803,.0078],.0014)
  // Bakelite, moulded in one: square, with eased edges, a hollow for the thumb.
  const path=[[.049,.0672],[.0575,.0695],[.0668,.0702],[.0742,.0668],[.0778,.058],[.0776,.044],[.0752,.029],[.0722,.0172],[.0706,.0122]],curve=new T.CatmullRomCurve3(path.map(([x,y])=>V(x,y,0)),false,'centripetal')
  b.put(BLACK,bar(curve,t=>[lerp(.0062,.0052,t)*(1+.18*sin(t*PI)),lerp(.0074,.0058,t)]),{along:'y',wear:p=>.3,shade:(p,n)=>1+.6*max(0,n.y)*0})
  b.box(['steel',{c:0x8f918f}],[.0035,.0035,.0128],{at:[.0535,.0685,0],r:.0012})
 })
}
// A bar with four eased sides along a curve that lies in the plane of x and y.
// tight brings the steps closer together at both ends.
function bar(curve,size,{steps=26,n=20,pow=3.4,tight=0,bulge=.42}={}){
 const pos=[],idx=[],p=V(),t=V(),rows=[[0,0],[0,.62],[0,.92]];for(let i=0;i<=steps;i++)rows.push([i/steps-tight*sin(i/steps*TAU)/TAU,1]);rows.push([1,.92],[1,.62],[1,0])
 rows.forEach(([u,k],j)=>{
  curve.getPointAt(u,p);curve.getTangentAt(u,t);const [a,b]=size(u),out=k<1?(u?1:-1)*bulge*min(a,b)*(1-k*k):0;p.addScaledVector(t,out)
  for(let i=0;i<=n;i++){const an=i/n*TAU,c=cos(an),s=sin(an),q=(abs(c)**pow+abs(s)**pow)**(-1/pow)*k;pos.push(p.x-t.y*c*q*a,p.y+t.x*c*q*a,s*q*b)}
  if(j)for(let i=0;i<n;i++){const q=j*(n+1)+i,b=q-n-1;idx.push(b,b+1,q,b+1,q+1,q)}
 })
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);return crease(g,50)
}
// The lid turns about its hinge, which is its origin. A low roof of eight sides.
export const HINGE=V(.0472,.0803,0)
export function cap(){
 return part('Moka lid',54,b=>{
  const bend=p=>{if(p.x<0&&p.y<.0032){const w=max(0,1-abs(p.z)/.0165);p.x-=.0225*w**1.1*smoothstep(-p.x,.028,.04)}}
  b.within({at:[-HINGE.x,0,0]},()=>{
   b.put(ALU,facets([[0,-.0012],[.037,-.0012],[.0392,-.0008,.3],[.0415,-.0002,.7],[.0421,.0009,.9],[.0414,.0022,.7],[.0385,.0034,.2],[.0245,.0084],[.0118,.0124,.2],[.0098,.0131,.6,.5],[.0058,.0133,.2,1],[0,.0133,0,1]],{bend}),{along:'y'})
   b.turn(ALU,[[.0046,.0132],[.0036,.0142,.4],[.0036,.0166,.4]],{n:12});b.turn(BLACK,[[.0036,.0162],[.0062,.0166,.2],[.0084,.0196,.2],[.0093,.0238,.1],[.0088,.0272,.3],[.0066,.0296,.5],[.0034,.0304,.2],[0,.0305,.1]],{n:24})
  })
  b.box(ALU,[.0105,.0034,.0072],{at:[-.0052,.0006,0],r:.0012})
 })
}

// ── Cups ─────────────────────────────────────────────────────────────
// Pressed steel under cream enamel with a blue rim. in(y) is how wide it is
// inside at a height: the wall runs into the floor in one round corner.
const wall=y=>lerp(.0302,.0362,clamp((y-.006)/.058,0,1)**.8),ROUND=.0088
export const CUP={high:.0665,floor:.0034,inner:y=>wall(y)-ROUND*(1-sqrt(1-clamp((.0034+ROUND-y)/ROUND,0,1)**2)),rim:.0368}
export function cup(seed){
 const r=ware(seed),chips=[];for(let i=0;i<5;i++)chips.push([r.rnd(0,TAU),i<3?CUP.high-.001:r.rnd(.001,.006),r.rnd(.0035,.0075)])
 return part('Enamel cup '+seed,seed,b=>{
  const h=CUP.high,out=[[0,.0016],[.022,.0016],[.0245,.0002,.35],[.0268,.0004,.35],[.0288,.0022,.1],[.0304,.0062]];for(let i=1;i<=9;i++)out.push([wall(.0062+i*.0062)+.0009,.0062+i*.0062])
  const inn=[];for(let i=9;i>1;i-=2)inn.push([wall(.0052+i*.0063),.0052+i*.0063]);for(let i=0;i<=7;i++){const a=i/7*PI/2,y=CUP.floor+ROUND*(1-sin(a));inn.push([wall(y)-ROUND*(1-cos(a)),y])}inn.push([.011,CUP.floor],[0,CUP.floor])
  // Where it was knocked, the steel shows on the side that was hit, not inside.
  const worn=p=>{let w=0;for(const [a,y,s] of chips){if(y<.02&&(p.y>.0033&&hypot(p.x,p.z)<wall(p.y)+.0004||hypot(p.x,p.z)<.02))continue;const q=atan2(p.x,p.z),d=abs(((q-a)%TAU+TAU+PI)%TAU-PI)*hypot(p.x,p.z);w=max(w,1-hypot(d,(p.y-y)*1.3)/s)}return max(0,w)*1.15+.04}
  b.turn(CREAM,[...out,[CUP.rim-.0002,h-.0012],...inn.slice(0)],{n:56,wear:worn})
  // The rolled edge, blue.
  const ring=[];for(let i=0;i<=10;i++){const a=i/10*TAU;ring.push([CUP.rim-.0004+.00195*cos(a),h-.0006+.0019*sin(a)])}
  b.turn(BLUE,ring,{n:56,wear:p=>worn(p)*1.05+.12})
  // A strap for a finger, welded on at two places.
  const ear=new T.CatmullRomCurve3([[wall(.0556)+.0007,.0556],[wall(.0558)+.0032,.0561],[.0432,.0577],[.0508,.0555],[.0562,.0465],[.0566,.0355],[.0532,.0252],[.0452,.0186],[wall(.0158)+.0042,.0161],[wall(.0155)+.0007,.0156]].map(([x,y])=>V(x,y,0)),false,'centripetal')
  b.put(BLUE,bar(ear,t=>{const w=max(0,1-min(t,1-t)/.085);return [.0017+.0005*w*w,.0049+.0007*w*w]},{steps:36,n:16,pow:2.6,tight:.7,bulge:0}),{along:'y',wear:p=>p.x>.053?.52:.3})
 })
}

// ── The gas ring ─────────────────────────────────────────────────────
// A squat blue cartridge, a brass valve with its wheel, a burner and four
// wires that carry the pot. REST is where the pot stands, FIRE where the flames
// begin.
export const RING={rest:.129,fire:.1085,r:.0195,wheel:V(.0405,.0835,0)}
export function burner(){
 return part('Gas ring',61,b=>{
  const paint=['cream',{c:0x24508c,r:.34}],bare=['steel',{c:0xa9aba8,r:.42}]
  b.turn(paint,[[0,.0022],[.043,.0022],[.0462,.0005,.6],[.0488,.0006,.85],[.0506,.0024,.9],[.0507,.0048,.5],[.0496,.0062,.3],[.0496,.0445,.05],[.0507,.0462,.55],[.0506,.0486,.85],[.0488,.0502,.7],[.0455,.0522,.15],[.036,.0585,.05],[.0235,.0632,.05],[.0165,.0645,.35]],{n:56,wear:p=>{const a=atan2(p.x,p.z),k=p.y<.006||p.y>.045&&p.y<.051?.58:.1;return k+.32*max(0,sin(a*3+p.y*60))*max(0,sin(a*7+1.3))}})
  // A cream band runs round it, and a flame in a ring that somebody has
  // printed there.
  b.turn(['cream',{c:0xe9dfc6,r:.4}],[[.04975,.0135],[.04985,.0138],[.04985,.0178],[.04975,.0181]],{n:56,wear:p=>.25+.4*max(0,sin(atan2(p.x,p.z)*5+.6))})
  for(const [k,c] of [[1,0xe9dfc6],[.55,0x24508c]]){const S=new T.Shape();S.moveTo(0,-.009*k);S.bezierCurveTo(.0085*k,-.009*k,.008*k,-.001*k,.0032*k,.0035*k);S.bezierCurveTo(.0022*k,.0065*k,.0018*k,.008*k,.0002*k,.0115*k);S.bezierCurveTo(-.0012*k,.006*k,-.0085*k,.003*k,-.0072*k,-.0035*k);S.bezierCurveTo(-.0062*k,-.0085*k,-.003*k,-.009*k,0,-.009*k);const g=new T.ShapeGeometry(S,10),p=g.attributes.position,R=.0498+(k<1?.00022:.00012);for(let i=0;i<p.count;i++){const a=p.getX(i)/R,y=p.getY(i);p.setXYZ(i,sin(a)*R,y,cos(a)*R)}g.computeVertexNormals();b.put(['cream',{c,r:.42}],g,{at:[0,.0305,0],wear:.35})}
  // The valve.
  b.turn(bare,[[.0165,.0635,.4],[.0172,.066,.7],[.0172,.0705,.7],[.0158,.072,.6],[.0118,.0726,.2]],{n:28});b.put('brass',facets([[.0098,.0722],[.0104,.0735,.6],[.0104,.0792,.4],[.0096,.0802,.7],[.0072,.0806,.2,1],[.0066,.0872,.2,1]],{sides:6,flat:[-1,1]}),{along:'y'})
  b.rod('brass',[.006,.0835,0],[.033,.0835,0],.0028);b.turn('brass',[[.0044,0],[.0044,.004,.5],[.0036,.0046,.5]],{n:12,at:[.0085,.0835,0],rot:[0,0,-PI/2]})
  // The burner: a pipe, a cup, a brass head with a crown of holes.
  b.turn(['steel',{c:0x8f8d86,r:.46}],[[.0068,.0862],[.0076,.0885,.4],[.0074,.0935],[.0102,.0965],[.0172,.1002,.2],[.0205,.1032,.5],[.0208,.1052,.6],[.0196,.1062,.4]],{n:36})
  b.turn(['brass',{c:0x9a7a45,r:.42}],[[.0198,.106],[.0203,.1068,.5],[.0203,.1102,.3],[.0192,.1115,.6],[.012,.1126,.2],[.004,.1118],[0,.1116]],{n:36,shade:p=>p.y>.108?.72:1})
  for(let i=0;i<JETS;i++){const a=(i+.5)/JETS*TAU;b.turn('soot',[[.0011,.0002],[0,.0002]],{n:7,at:[cos(a)*.0204,.1086,sin(a)*.0204],rot:[0,-a,-PI/2]})}
  // Four wires, bent by a machine and then by use, joined by a ring below.
  const wire=['steel',{c:0x9b9b95,r:.4}]
  for(let i=0;i<4;i++){const a=(i+.5)*PI/2,d=.0008*sin(i*2.7),at=(r,y)=>[cos(a)*r,y,sin(a)*r];b.tube(wire,[at(.0168,.0692),at(.027,.0712),at(.041,.0815),at(.0535,.1015),at(.0572,.118+d),at(.0555,.1268+d),at(.0495,RING.rest-.0017),at(.036,RING.rest-.0017),at(.0225,RING.rest-.002),at(.0185,RING.rest-.0062)],.0017,{n:8,steps:46,wear:.55,shade:p=>hypot(p.x,p.z)<.05&&p.y>.12?.62:1})}
  const hoop=[];for(let i=0;i<24;i++){const a=i/24*TAU;hoop.push([cos(a)*.0405,.0818,sin(a)*.0405])}b.tube(wire,hoop,.0013,{closed:true,steps:60,n:6,wear:.4})
 })
}
export const JETS=18
export function wheel(){return part('Gas wheel',62,b=>{b.turn(BLACK,[[0,-.0006],[.0085,-.0006],[.0098,.0004,.4],[.0098,.0062,.4],[.0086,.0074,.6],[.0032,.0076],[.0024,.0068],[0,.0068]],{n:24,wob:0,shade:(p,n)=>abs(n.y)<.4?.8:1.15,rot:[0,0,-PI/2]});for(let i=0;i<12;i++){const a=i/12*TAU;b.rod(BLACK,[.0008,cos(a)*.0098,sin(a)*.0098],[.006,cos(a)*.0098,sin(a)*.0098],.0011)}b.box('cream',[.0004,.0052,.0011],{at:[.0076,.0052,0],r:.0001})})}

// ── Coffee, spoon, matches, canister ─────────────────────────────────
export const TIN={r:.0395,high:.094,full:.066}
// A flat shape in small pieces, so that it can lie round something.
function finer(g,edge){
 let p=g.index?g.toNonIndexed().attributes.position.array:g.attributes.position.array,l=[];for(let i=0;i<p.length;i+=9)l.push(Array.from(p.slice(i,i+9)))
 for(let pass=0;pass<9;pass++){const next=[];let cut=false;for(const t of l){let k=0,long=0;for(let i=0;i<3;i++){const j=(i+1)%3,d=hypot(t[i*3]-t[j*3],t[i*3+1]-t[j*3+1]);if(d>long){long=d;k=i}}
  if(long<=edge){next.push(t);continue}cut=true;const a=t.slice(k*3,k*3+3),b=t.slice((k+1)%3*3,(k+1)%3*3+3),c=t.slice((k+2)%3*3,(k+2)%3*3+3),m=a.map((v,i)=>(v+b[i])/2);next.push([...a,...m,...c],[...m,...b,...c])}l=next;if(!cut)break}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(l.flat(),3));o.computeVertexNormals();return o
}
export function tin(){
 return part('Coffee tin',71,b=>{
  const {r,high:h}=TIN,red=['cream',{c:0x7c2417,r:.38}],cream=['cream',{c:0xe6d7b4,r:.42}],gold=['tin',{c:0xb4945a,r:.4}],knocks=p=>{const a=atan2(p.x,p.z);return .1+.42*max(0,sin(a*2+p.y*40))*max(0,sin(a*5+2))*max(0,sin(p.y*90+a))}
  b.turn(gold,[[0,.001],[r-.003,.001],[r-.001,0,.7],[r+.0009,.0006,.8],[r+.0009,.0022,.6],[r,.003,.4]],{n:52})
  b.turn(red,[[r,.003],[r,.0235]],{n:52,wear:knocks});b.turn(cream,[[r+.0001,.0235],[r+.0001,.0655]],{n:52,wear:knocks});b.turn(red,[[r,.0655],[r,h-.012]],{n:52,wear:knocks})
  for(const y of [.0235,.0655])b.turn(gold,[[r+.0001,y-.0009],[r+.0003,y],[r+.0001,y+.0009]],{n:52,wear:.4})
  b.turn(gold,[[r,h-.012],[r-.0012,h-.0112,.5],[r-.0012,h-.001,.5],[r-.0018,h,.8],[r-.0024,h-.001,.4],[r-.0024,.0045],[0,.004]],{n:52})
  // What is printed on it: three peaks, and a cup with its steam.
  const wrap=(S,c,at,k=1)=>{const g=finer(new T.ShapeGeometry(S,8),.0035),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=(p.getX(i)*k+at[0])/r,y=p.getY(i)*k+at[1];p.setXYZ(i,sin(a)*(r+.00028),y,cos(a)*(r+.00028))}g.computeVertexNormals();b.put(['cream',{c,r:.42}],g,{wear:.28})}
  const hill=new T.Shape();hill.moveTo(-.019,0);hill.lineTo(-.0105,.0125);hill.lineTo(-.0068,.0088);hill.lineTo(-.0005,.0192);hill.lineTo(.0058,.0098);hill.lineTo(.0098,.0142);hill.lineTo(.019,0);hill.closePath()
  const snow=new T.Shape();snow.moveTo(-.0044,.0128);snow.lineTo(-.0005,.0192);snow.lineTo(.0036,.013);snow.lineTo(.0018,.0142);snow.lineTo(.0002,.0122);snow.lineTo(-.0018,.0146);snow.closePath()
  for(const o of [0,TAU*r/2]){wrap(hill,0x33506a,[o,.0332]);wrap(snow,0xf0e8d6,[o,.0333]);const bar=new T.Shape();bar.moveTo(-.021,0);bar.lineTo(.021,0);bar.lineTo(.021,.0022);bar.lineTo(-.021,.0022);bar.closePath();wrap(bar,0x7c2417,[o,.0288])}
 })
}
export function tinLid(){return part('Tin lid',72,b=>{const r=TIN.r,gold=['tin',{c:0xb4945a,r:.4}],red=['cream',{c:0x7c2417,r:.36}];b.within({at:[0,0,r]},()=>{b.turn(gold,[[r+.0002,-.0095,.6],[r+.0008,-.0088,.7],[r+.0005,-.0005,.4]],{n:52});b.turn(red,[[r+.0005,-.0005,.6],[r-.0008,.0012,.8],[r-.004,.0014,.3],[r-.0055,.0006,.2],[.016,.0009],[0,.0012]],{n:52,wear:p=>.12+.45*smoothstep(hypot(p.x,p.z),r-.004,r)});b.turn(gold,[[r-.0008,-.0088],[r-.0008,-.0004],[0,-.0002]].reverse(),{n:40})});b.rod(gold,[-.009,-.0052,-.0009],[.009,-.0052,-.0009],.0016)})}
// The spoon lies along x, its bowl at -x, about the middle of its handle.
export const SPOON={bowl:V(-.052,.001,0),long:.122}
export function spoon(){
 return part('Coffee spoon',73,b=>{
  const metal=['steel',{c:0xb9b8b1,r:.3}],pos=[],idx=[],nu=20,nv=9,cloth=[]
  for(const side of [0,1])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=i/nu*TAU,k=j/nv,x=cos(a),z=sin(a),q=1-.13*x,h=-.0062*(1-k*k)**.8;pos.push(-.052+x*k*.0162,.0012+h-(side?.0009:0)+.0008*max(0,x)*k,z*k*.0106*q);cloth.push([x*k*.02,k*.01,z*k*.01]);if(i<nu&&j<nv){const p=side*(nv+1)*(nu+1)+j*(nu+1)+i,n=p+nu+1;side?idx.push(p,n,p+1,p+1,n,n+1):idx.push(p,p+1,n,p+1,n+1,n)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.userData={cloth,wear:pos.filter((_,i)=>i%3===0).map(()=>.3)};b.put(metal,crease(g,50))
  const ear=new T.CatmullRomCurve3([[-.0372,.0012],[-.031,.0026],[-.018,.0052],[.01,.0062],[.045,.0034],[.062,.0022]].map(([x,y])=>V(x,y,0)),false,'centripetal')
  b.put(metal,bar(ear,t=>[.00085,lerp(.0023,.0056,smoothstep(t,.3,1))+.0014*(1-smoothstep(t,0,.12))].map((v,i)=>i?v*sqrt(max(.03,1-(max(0,t-.945)/.055)**2)):v),{steps:26,n:14,pow:2.4,tight:.8}),{along:'x',wear:.35})
 })
}
export const BOX={x:.054,y:.0155,z:.036}
export function matches(){
 return part('Matches',81,b=>{
  const {x,y,z}=BOX,OUT=.0115,card=c=>['paper',{c,r:.9}],yellow=0xd9a72f,g=.0006
  // The sleeve, open at both ends, with the drawer pushed out a little.
  b.box(card(yellow),[x-.004,g,z],{at:[-.002,y-g/2,0],r:.0002,plain:true});b.box(card(0xc9b48a),[x-.004,g,z],{at:[-.002,g/2,0],r:.0002,plain:true})
  for(const s of [-1,1]){b.box(card(yellow),[x-.004,y,g],{at:[-.002,y/2,s*(z/2-g/2)],r:.0002,plain:true});b.box(['paper',{c:0x3a2219,r:.98}],[x-.0062,y-.004,.0003],{at:[-.002,y/2,s*(z/2+.0001)],r:.0001,plain:true,shade:p=>.8+.35*sin(p.x*900)*.3})}
  b.box(card(0xd8c69c),[x-.002,.0006,z-.0022],{at:[OUT,.0012,0],r:.0002,plain:true});b.box(card(0xd8c69c),[.0006,y-.0025,z-.0022],{at:[x/2+OUT-.001,y/2,0],r:.0002,plain:true});for(const s of [-1,1])b.box(card(0xd8c69c),[x-.002,y-.0025,.0006],{at:[OUT,y/2,s*(z/2-.0014)],r:.0002,plain:true})
  for(let i=0;i<11;i++){const q=-.013+(i%7)*.0042+(i>6?.0045:0),up=.004+.0013*((i*5)%3)+(i>6?.0045:0);b.box(['ash',{c:0xd8b98a}],[.043,.0021,.0021],{at:[.0118+.0012*sin(i*5),up,q],r:.0003,plain:true,rot:[0,.02*sin(i*3),0]});b.ball(['clay',{c:0x9c2a1a,r:.85}],.002,{at:[.0333+.0012*sin(i*5),up,q-.0004*sin(i*3)]})}
  // On top: a red sun behind a peak, in a frame.
  const flat=(S,c,h)=>{const q=new T.ShapeGeometry(S,16);q.rotateX(-PI/2);b.put(card(c),q,{at:[-.002,y+h,0]})},f=new T.Shape();oblong(f,0,0,x-.009,z-.006,.002);f.holes.push(oblong(new T.Path(),0,0,x-.0105,z-.0075,.0014));flat(f,0x7c2417,.00012)
  const sun=new T.Shape();sun.absarc(.004,.0035,.0072,0,TAU);flat(sun,0xa62f1c,.00014);const top=new T.Shape();top.moveTo(-.019,-.0112);top.lineTo(-.0045,.0052);top.lineTo(.0012,-.0012);top.lineTo(.0062,.0024);top.lineTo(.019,-.0112);top.closePath();flat(top,0x26394a,.0002);const cap1=new T.Shape();cap1.moveTo(-.0082,.001);cap1.lineTo(-.0045,.0052);cap1.lineTo(-.0008,.001);cap1.lineTo(-.003,.0018);cap1.lineTo(-.005,.0002);cap1.closePath();flat(cap1,0xefe6d2,.00026)
 })
}
export function match(){return part('Match',82,b=>{b.box(['ash',{c:0xd8b98a}],[.044,.0021,.0021],{at:[.022,0,0],r:.0003,plain:true,shade:p=>p.x>.012?.3:1});b.ball(['clay',{c:0x2a1512,r:.9}],.0023,{at:[.0445,0,0]})})}
// Two litres in white plastic that lets the water be seen. shape(y) is the
// outline at a height, shared by the body and by what stands in it.
export const CANISTER={x:.126,z:.084,high:.244,body:.182,floor:.0022,lip:V(.0405,.2085,0),full:2}
export const outline=(n=40,grow=0,{x,z}=CANISTER)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU,c=cos(a),s=sin(a),k=(abs(c)**5+abs(s)**5)**-.2;return [c*k*(x/2+grow),s*k*(z/2+grow)]})
export function canister(){
 return part('Canister',91,b=>{
  const white=['clay',{c:0xe9ebe6,r:.46}],n=44,rows=[[0,.0012],[.55,.0012],[.9,0],[.965,.0006],[.992,.0032],[1,.0075]];for(let i=0;i<=20;i++){const y=.0075+i*.0079,rib=y>.03&&y<.15?-.0018*max(0,cos(y*TAU/.024))**6:0;rows.push([1+rib/.05,y])}
  for(const [k,y] of [[.995,.171],[.972,.1765],[.93,.1805],[.86,.183],[.0,.1845]])rows.push([k,y])
  const pos=[],idx=[],cloth=[],ring=outline(n);rows.forEach(([k,y],j)=>{for(let i=0;i<=n;i++){const [x,z]=ring[i%n];pos.push(x*k,y,z*k);cloth.push([x,y,z])}if(j)for(let i=0;i<n;i++){const q=j*(n+1)+i,p=q-n-1;idx.push(p,q,p+1,p+1,q,q+1)}})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.userData={cloth};b.put(white,crease(g,42),{shade:p=>p.y<.012?.86:1})
  // The seam of the mould.
  for(const s of [-1,1])b.box(white,[.0009,.166,.0009],{at:[.018,.09,s*(CANISTER.z/2+.0001)],r:.0002,plain:true})
  // Neck and handle.
  b.turn(white,[[.0165,.181],[.0158,.1865],[.0158,.1945],[.0172,.1955,.3],[.0172,.1972,.3],[.0146,.198],[.0146,.2075],[.0138,.2085,.3],[.0125,.2075],[.0125,.186],[0,.185]],{n:28,at:[CANISTER.lip.x,0,0]})
  const grip=new T.CatmullRomCurve3([[.0205,.182],[.0165,.2],[.004,.2125],[-.0145,.2145],[-.034,.2095],[-.0475,.1965],[-.052,.179]].map(([x,y])=>V(x,y,0)),false,'centripetal');b.put(white,bar(grip,t=>[.0056,.0092],{steps:28,n:18,pow:2.8}),{along:'x'})
 })
}
// The cap hangs about the middle of its foot.
export function stopper(){return part('Canister cap',92,b=>{const blue=['clay',{c:0x2c5f97,r:.4}];b.turn(blue,[[.0148,0],[.0176,.0003,.2],[.0179,.0014,.2],[.0177,.0138,.2],[.0162,.0156,.4],[.0148,.0158],[.0142,.0148],[0,.0148]],{n:36});for(let i=0;i<24;i++){const a=i/24*TAU;b.box(blue,[.0012,.0112,.0014],{at:[cos(a)*.0181,.0072,sin(a)*.0181],rot:[0,-a,0],r:.0004,plain:true})}b.turn(blue,[[.0148,.0008],[.0142,.0136],[0,.0138]].reverse(),{n:24})})}
export {skin,stuff,oblong}
