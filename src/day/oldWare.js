import * as T from 'three'
import {dice} from './litter.js'

// The shapes of what lies about on the first day: old wood, schist, zinc and
// jute, and the flame of a lantern. k is a bench of ware.js that puts parts
// together into one mesh.
const {abs,atan2,cos,hypot,max,min,PI,sin,sqrt}=Math,TAU=2*PI,V=(...a)=>new T.Vector3(...a),step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)}

// ── Shapes ───────────────────────────────────────────────────────────
// All stand on the floor, with the origin in the middle of what they stand on.
// Larch and ash that have hung in smoke and lain in rain are grey, and darker
// than one thinks.
const OLD=0x6c655c
export const DARK=0x51483d
// Smooth noise from 0 to 1 in two directions, always the same for one place.
const spot=(x,y)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
const soft=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (spot(i,j)*(1-a)+spot(i+1,j)*a)*(1-b)+(spot(i,j+1)*(1-a)+spot(i+1,j+1)*a)*b}
// The years in a piece of wood run along it, some hard and pale, some soft and
// worn to a groove, and round a knot they part.
const years=(x,z,n,knots=[])=>{let w=z;for(const [a,b,R] of knots){const e=hypot((x-a)*.42,z-b);w+=(z-b>0?1:-1)*R*.8*Math.exp(-e*e/(R*R*1.6))}
 const l=soft(x*1.1+n*7,w*150)*.55+soft(x*2.3+n*3,w*62)*.45;let k=.62+.72*l;for(const [a,b,R] of knots)k*=1-.62*step(R*1.1,R*.55,hypot((x-a)*.7,z-b));return k*(.88+.24*soft(x*3.1+n,z*9+n))}
// An old board has worked: it is bent, its ends have split and its edges are not
// straight any more.
export function plank(k,long,wide,thick,seed,{sag=.006}={}){
 const r=dice(seed),N=20,M=20,g=new T.BoxGeometry(long,thick,wide,N,1,M),p=g.attributes.position,side=[r()*6,r()*6],cup=.004*(r()<.5?-1:1),ends=Array.from({length:4},()=>[...Array(8)].map(()=>r())),knots=Array.from({length:2+(r()*2|0)},()=>[(r()-.5)*long*.86,(r()-.5)*wide*.62,.012+.010*r()])
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const u=x/long,w=z/wide,q=Math.round((w+.5)*6),e=max(0,abs(u)-.42)/.08
  z+=(w>0?1:-1)*abs(w)*2*(.004*sin(x*5+side[w>0?0:1])+.0025*sin(x*17+side[0]));y+=sag*(1-4*u*u)+cup*(4*w*w-.5)+.0035*sin(x*2.1+w*2+side[1])
  if(abs(u)>.499)x-=Math.sign(u)*(.004+.022*ends[u>0?0:1][q]*(q%2?1:.35))
  p.setXYZ(i,x,y*(1-.12*e),z)
 }
 g.computeVertexNormals();k.put(['grey',{c:OLD}],g,{along:'x',wear:a=>.35*step(.44,.5,abs(a.z)/wide)+.2,shade:(a,n)=>(n.y<-.5?.72:1)*(1-.35*step(.46,.5,abs(a.x)/long))*(abs(n.y)>.4?years(a.x,a.z+(n.y<0?3:0),seed,knots):.8)})
}
// Schist splits in leaves, so its rim is a stair of broken layers, and here and
// there one of them has come off the face as well.
const LICHEN=[0x8f9086,0x7b7d6a,0x868172].map(c=>new T.Color(c)),RUST=new T.Color(0x5a3f29)
export function slab(k,wide,deep,thick,seed){
 const r=dice(seed),C=9+(r()*3|0),n=30,layers=4,out=[],at=[],nor=[],tint=[],WARM=r()
 const corner=Array.from({length:C},(_,i)=>{const a=(i+.5*(r()-.5))/C*TAU,c=cos(a),s=sin(a),m=1/max(abs(c),abs(s)),q=(.80+.20*r())*(m*.74+.28);return [c*wide/2*q,s*deep/2*q]})
 for(let i=0;i<n;i++){const u=i/n*C,j=u|0,f=u-j,[a,b]=corner[j],[c,d]=corner[(j+1)%C],e=f?.006*(r()-.5):0;out.push([a+(c-a)*f+e,b+(d-b)*f+e])}
 const jag=Array.from({length:layers+1},()=>[...Array(n)].map(()=>r())),gone=[r()*TAU,r()*TAU],much=.10+.12*r()
 const ring=(y,l)=>out.map(([x,z],i)=>{
  const a=i/n*TAU,off=(l>=layers-1?much*step(.35,.95,cos(a-gone[l-layers+1])):0)+.010+.030*jag[l][i]*(l===0||l>=layers-1?1.2:.6)
  return [x*(1-off),y+.0016*sin(x*21+z*13+l),z*(1-off)]})
 const tri=(a,b,c,t)=>{const u=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]),v=V(c[0]-a[0],c[1]-a[1],c[2]-a[2]),m=u.cross(v).normalize();for(const p of [a,b,c]){at.push(...p);nor.push(m.x,m.y,m.z);tint.push(t)}}
 const band=(a,b,t)=>{for(let i=0;i<n;i++){const j=(i+1)%n;tri(a[i],b[i],b[j],t);tri(a[i],b[j],a[j],t)}}
 let low=null;const cuts=[0,.22+.1*r(),.5+.1*r(),.80+.06*r(),1]
 for(let l=0;l<layers;l++){
  const a=ring(thick*cuts[l],l),b=a.map(([x,,z],i)=>[x*(1-.004*(i%3)),thick*cuts[l+1]-.0005+.0016*sin(x*21+z*13+l),z*(1-.004*(i%2))])
  if(low)band(low,a,1)
  else{const m=[0,.001,0];for(let i=0;i<n;i++)tri(m,a[i],a[(i+1)%n],.7)}
  band(a,b,.62+.25*r());low=b
 }
 // The face is where it split: long flakes one over the other, each ending in a
 // little step, all of them lying one way.
 const lie=(r()-.5)*.3,across=(x,z)=>z*cos(lie)-x*sin(lie),along=(x,z)=>x*cos(lie)+z*sin(lie),S=seed*13
 const flake=(x,z)=>{const h=soft(along(x,z)*5.5+S,across(x,z)*11+soft(x*23,z*23)*.5)*4;return min(3,Math.floor(h)+step(.86,1,h-Math.floor(h)))},face=(x,z,e)=>thick-.0052+(.0016*flake(x,z)+.0009*soft(along(x,z)*9+S,across(x,z)*70))*e+.0008*sin(x*17+seed)
 const rows=[...new Set([...low.map(p=>p[2]),...Array.from({length:47},(_,i)=>{const a=min(...low.map(p=>p[2])),b=max(...low.map(p=>p[2]));return a+(b-a)*i/46})])].sort((a,b)=>a-b).filter((z,i,l)=>!i||i===l.length-1||z-l[i-1]>1e-4)
 const G=[],GI=[],W=26;for(const z of rows){
  let a=9,b=-9;for(let i=0;i<n;i++){const [p,,q]=low[i],[u,,w]=low[(i+1)%n];if(abs(q-z)<2e-4){a=min(a,p);b=max(b,p)}else if((q-z)*(w-z)<0){const x=p+(u-p)*(z-q)/(w-q);a=min(a,x);b=max(b,x)}}
  for(let i=0;i<=W;i++){const x=a+(b-a)*i/W,e=min(1,min(i,W-i)*(b-a)/W/.03,(z-rows[0])/.03,(rows.at(-1)-z)/.03);G.push(x,face(x,z,e)+.0045*(1-e),z)}}
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<W;i++){const a=j*(W+1)+i,b=a+W+1;GI.push(a,b,a+1,a+1,b,b+1)}
 const top=new T.BufferGeometry();top.setAttribute('position',new T.Float32BufferAttribute(G,3));top.setIndex(GI);top.computeVertexNormals()
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 let v=0;const base=['stone',{c:[0x6b6a66,0x605f5b,0x6f6a61][seed%3],r:.93}]
 // Rust runs along the breaks and out of a few places in the face.
 k.put(base,g,{along:'y',wear:0,shade:(a,m,c)=>{const t=tint[v++];if(m.y<.5&&m.y>-.5)c.lerp(RUST,(.10+.26*WARM)*(.5+.5*sin(a.x*60+a.z*47)));return t*(.93+.07*sin(a.x*9+a.z*6+seed))}})
 // Lichen sits on it in crusts with an edge, paler towards their rims.
 const crusts=Array.from({length:3+(r()*4|0)},()=>{const a=r()*TAU,q=sqrt(r())*.8,j=(a/TAU*n|0)%n;return [low[j][0]*q,low[j][2]*q,.012+.034*r()*r(),LICHEN[r()*3|0]]})
 k.put(base,top,{along:'y',wear:0,shade:(a,m,c)=>{
  const u=along(a.x,a.z),w=across(a.x,a.z),f=flake(a.x,a.z),line=soft(u*9+S,w*130)*.5+soft(u*34+S,w*120)*.5
  const h=f%1;let t=.60+.42*line+.05*f-(h>.02&&h<.98?.30:0);const e=soft(u*7+S*2,w*13+S)*.8+.2*soft(u*50,w*50);if(e>.64)c.lerp(RUST,min(.5,(e-.64)*2.4)*(.2+.8*WARM))
  for(const [x,z,R,L] of crusts){const q=hypot(a.x-x,a.z-z)/R+.75*(soft(a.x*110+S,a.z*110)-.5);if(q<1){c.lerp(L,.72);t=max(t,.72)*(.86+.26*step(.5,.95,q))}}
  return t}})
 return corner.flatMap(([x,z])=>[V(x*.985,0,z*.985),V(x*.985,thick,z*.985)])
}
export const shapes={
 // Twigs of birch, tied twice round an ash stick.
 broom(k){
  k.tube(['ash',{c:0x74614a}],[[0,.20,0],[.007,.58,.003],[-.004,1.04,-.002],[.005,1.50,.003]],t=>.0142-.0022*t+.0009*sin(t*23),{n:10,steps:20,wear:t=>t>.3?.75:.2})
  // The bundle is thick inside, so that no light comes through its neck.
  k.turn(['bark',{c:0x2f1f17}],[[0,.088],[.02,.085],[.054,.10],[.046,.17],[.033,.24],[.024,.30],[.021,.37],[0,.376]],{along:'y',n:11,wob:.12})
  const r=dice(71),TWIG=[0x4a2f22,0x5a3a28,0x3b271d,0x6b4a30,0x7a5636];for(let i=0;i<190;i++){
   const a=r()*TAU,q=i<120?.55+.45*sqrt(r()):sqrt(r()),x=cos(a)*q,z=sin(a)*q,h=.345+.07*r()*r(),end=.052*r()*r(),bow=.020*(r()-.5),b=bow*sin(a)
   k.tube(['bark',{c:TWIG[r()*5|0]}],[[x*.023,h,z*.022],[x*.032,.265,z*.030],[x*.072+bow,.14,z*.056+b],[x*.112+bow*2,.06,z*.076+b*2],[x*.150+bow*2.6,end,z*.090+b*3-.004]],t=>.0025-.0016*t,{n:3,steps:6,caps:false})
  }
  for(const [y,R] of [[.355,.026],[.345,.0265],[.268,.034],[.258,.0345]])k.ring(['bark',{c:0x8a6a3e}],R,.0034,{at:[0,y,0],rot:[.05,0,.04],n:6,steps:18})
 },
 bucket(k){
  const OLDZINC=['zinc',{c:0x7d8384,r:.58,m:.55}],rust=(a,n,c)=>{const deep=n.y>.6&&a.y<.05,e=step(.045,.0,a.y+.012*sin(atan2(a.z,a.x)*5))+.8*step(.55,.9,sin(atan2(a.z,a.x)*3+1)*sin(a.y*9+.6));c.lerp(RUST,deep?.92:min(.8,e*.7));return deep?.34+.3*soft(a.x*60,a.z*60):hypot(a.x,a.z)<.10+.12*a.y&&a.y>.03?.62+1.2*a.y:1}
  k.turn(OLDZINC,[[0,.012],[.096,.012],[.098,0,.6],[.103,0,.8],[.1045,.016,.4],[.1125,.06],[.121,.12],[.130,.185],[.1385,.246,.1],[.1435,.249,1],[.1445,.2535,1],[.1400,.2555,.8],[.1352,.246],[.128,.18],[.115,.10],[.1015,.020],[0,.018]],{wob:.012,shade:rust})
  for(const [y,R] of [[.085,.1156],[.178,.1292]])k.ring(OLDZINC,R,.0024,{at:[0,y,0],flat:1.7,wear:.4})
  for(const s of [-1,1]){k.box(OLDZINC,[.010,.045,.040],{at:[s*.1405,.222,0],r:.003,rot:[0,0,s*-.15]});k.ring('iron',.0095,.0024,{at:[s*.150,.232,0],rot:[0,0,PI/2],n:7,steps:14})}
 },
 // Three legs stand on any floor. Their heads show in the seat.
 stool(k){
  const r=dice(9);k.turn(['grey',{c:0x695a48}],[[0,.352],[.126,.352],[.139,.357,.4],[.146,.366,.9],[.1475,.378,1],[.143,.388,1],[.130,.3925,.6],[.06,.391,.5],[0,.3895,.5]],{along:'x',n:40,wob:.016})
  for(let i=0;i<3;i++){const a=i*TAU/3+.3,s=sin(a),c=cos(a);k.rod(['grey',{c:DARK}],[s*.078,.36,c*.078],[s*(.156+.008*r()),.004,c*(.156+.008*r())],.0165,.0125,{wear:.3});k.turn(['cut',{c:0x6f5a43}],[[.0163,.385],[.0158,.3930,.8],[.0140,.3939,.3],[0,.3940]],{at:[s*.0763,0,c*.0763],along:'y',n:16,wob:.05})}
 },
 // Staves, one of them longer, with a hole for the hand.
 pail(k){
  const n=13;for(let i=0;i<n;i++){const a=i*TAU/n,h=i?.215+.003*(i%3):.315,g=t=>.107+.016*t;k.sheet(['grey',{c:i%3?0x6d6150:0x5e5344}],(u,v)=>{const b=a+(u-.5)*TAU/n*.965,R=g(v*h/.22);if(!i&&v>.72){const e=(v-.72)/.28;return [sin(a+(b-a)*(1-.55*e*e))*R,v*h,cos(a+(b-a)*(1-.55*e*e))*R]}return [sin(b)*R,v*h,cos(b)*R]},3,i?3:8,{thick:.013,turned:true,wear:(u,v)=>v>.95?.8:.25})}
  k.turn(['grey',{c:DARK}],[[0,.014],[.106,.014],[.106,.026],[0,.026]],{along:'x'})
  k.turn('soot',[[0,-.0068],[.0115,-.0068],[.0115,.0068],[0,.0068]],{at:[0,.284,.1262],rot:[PI/2+.07,0,0],n:14})
  for(const [y,R] of [[.052,.1178],[.164,.1258]])k.ring('iron',R,.0036,{at:[0,y,0],flat:3.1,n:8,wear:.15})
 },
 // A forked ash branch, split and bent over steam.
 fork(k){
  const c={c:0x6d6150};k.tube(['ash',c],[[0,.004,0],[.006,.5,0],[-.005,1,.004],[0,1.24,0]],t=>.0165-.002*t,{n:10,steps:16,wear:.6})
  for(const s of [-1,0,1])k.tube(['ash',c],[[s*.004,1.17,0],[s*.05,1.29,.004],[s*.10,1.42,-.012],[s*.115,1.60,-.075]],t=>.0112-.0068*t,{n:8,steps:14,wear:.5})
  k.rod(['ash',c],[-.082,1.335,-.004],[.082,1.335,-.004],.007,.007);k.ring('iron',.0205,.0026,{at:[0,1.20,0],flat:2.6,wear:.2})
 },
 // A sack of jute, folded twice, with the mouth on top.
 sack(k){
  // The way of the cloth from the bottom layer to the mouth, seen from the side.
  const way=new T.CatmullRomCurve3([[.165,.012],[.05,.011],[-.08,.012],[-.172,.013],[-.190,.026],[-.170,.040],[-.05,.038],[.09,.039],[.158,.041],[.176,.054],[.155,.066],[.05,.064],[-.03,.063],[-.085,.062]].map(([z,y])=>V(0,y,z)),false,'centripetal'),p=V()
  const rough=(x,s,k)=>.5*sin(x*11+s*9+k)+.35*sin(x*27-s*17+k*2)+.25*sin(x*8+s*38+k)
  k.sheet(['rope',{c:0x75654a}],(u,v)=>{
   way.getPointAt(min(1,max(0,v)),p);const e=abs(u-.5)*2,l=v*9,w=.272+.012*sin(l*1.7)+.006*sin(l*5),x=(u-.5)*2*w+.007*sin(l*2.3+u*3),up=step(.0,.9,v)
   const f=rough(x*2,v*3,1)*(.0022+.0060*up);return [x,max(.007,p.y*(1-.34*e**5)+f+.005*up*sin(x*13+1)),p.z+.008*sin(x*7+l)+.004*sin(x*23+l*3)]
  },26,54,{thick:.0085,shade:(a,n)=>n.y<-.4?.55:.80+.2*step(.012,.07,a.y),wear:0})
  // The hem of the mouth and the seam along one side.
  const line=(c,r)=>k.tube(['rope',{c:0x9a8560}],c,r,{n:5,steps:30})
  line(Array.from({length:9},(_,i)=>{const x=(i/8-.5)*.50;return [x,.0725+.004*sin(x*13+1)+.002*sin(i*2),-.078+.010*sin(x*7+9)]}),.0022)
  line([[.262,.060,-.07],[.268,.061,.04],[.262,.058,.13],[.268,.042,.170],[.262,.034,.10],[.268,.033,-.05]],.0024)
 },
 // Sheet iron, folded and riveted, on a strap that has held two winters.
 bell(k){
  k.turn(['iron',{c:0x4a4038}],[[.012,.108],[.026,.104,.3],[.031,.094,.3],[.036,.05],[.045,.006,.6],[.0445,.001,.9],[.042,.004,.4],[.0335,.05],[.028,.09],[0,.098]],{n:26,scale:[1.18,1,.82]})
  k.ring('iron',.0125,.0032,{at:[0,.116,0],rot:[PI/2,0,0],n:7,steps:14,wear:.4});k.rod('iron',[0,.09,0],[.006,.014,.004],.0022,.0022);k.ball('iron',.0092,{at:[.006,.012,.004],wear:.5})
  k.sheet(['leather',{c:0x3f2a1c}],(u,v)=>{const a=u*TAU,R=.092;return [(v-.5)*.030,.122+R*(1-cos(a))*1.12,R*sin(a)*.62*(1+.1*sin(a*2))]},30,2,{thick:.0042,wear:(u,v)=>.3})
  k.box('brass',[.026,.034,.005],{at:[0,.225,.058],rot:[.3,0,0],r:.002,wear:.5})
 }
}
// A nail from a smith, bent up at its end. `out` is the way out of the wall.
export function nail(k,[x,y,z],[a,c]){k.tube(['iron',{c:0x3a302a}],[[x-a*.17,y-.010,z-c*.17],[x-a*.02,y-.006,z-c*.02],[x+a*.012,y-.002,z+c*.012],[x+a*.020,y+.022,z+c*.020]],t=>.0062-.0026*t,{n:7,steps:10})}

// ── A flame ──────────────────────────────────────────────────────────
// A paraffin flame turns to whoever looks at it, and round it is the soft light
// that one sees in the eye.
export function wick(){
 const u={clock:{value:0},power:{value:0}},m=new T.Mesh(new T.PlaneGeometry(1,1,1,6).translate(0,.5,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,
  vertexShader:'varying vec2 st;uniform float power;void main(){st=uv;vec3 at=(modelMatrix*vec4(0.,0.,0.,1.)).xyz,side=normalize(cross(vec3(0.,1.,0.),cameraPosition-at));gl_Position=projectionMatrix*viewMatrix*vec4(at+side*position.x*.024+vec3(0.,position.y*.052*(.35+.65*power),0.),1.);}',
  fragmentShader:`varying vec2 st;uniform float clock,power;void main(){if(power<.02)discard;float y=st.y,x=(st.x-.5)*2.;x+=sin(clock*9.+y*5.)*.09*y;
   float w=sqrt(max(0.,y))*(1.-pow(y,1.7))*1.24,d=abs(x)/max(.001,w),edge=1.-smoothstep(.52,1.,d),core=(1.-smoothstep(.0,.7,d))*smoothstep(.08,.34,y)*(1.-smoothstep(.62,.96,y));
   vec3 blue=vec3(.1,.22,.85)*(1.-smoothstep(.04,.3,y))*.35,c=mix(vec3(1.1,.42,.07),vec3(1.35,1.1,.62),core)*smoothstep(.02,.24,y)+blue;float a=edge*min(1.,power*3.);if(a<.01)discard;gl_FragColor=vec4(c*a*1.5,a*.6);}`}))
 m.name='flame';m.renderOrder=8;m.frustumCulled=false;m.userData.u=u;m.userData.trim=true;m.userData.solid=false;return m
}
export function halo(){
 const u={power:{value:0}},m=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:u,
  vertexShader:'varying vec2 st;varying float seen;void main(){st=uv*2.-1.;seen=1.-smoothstep(.35,.62,dot(normalize(cameraPosition-modelMatrix[3].xyz),normalize(modelMatrix[1].xyz)));vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xyz*=1.-.13/length(p.xyz);p.xy+=position.xy*.62;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec2 st;varying float seen;uniform float power;void main(){float r=length(st);if(r>1.||power<.004)discard;gl_FragColor=vec4(vec3(1.,.56,.22)*seen*power*(.10*pow(1.-r,3.)+.55*exp(-r*22.)),0.);}'}))
 m.name='glow';m.renderOrder=9;m.frustumCulled=false;m.userData.u=u;m.userData.trim=true;m.userData.solid=false;return m
}
// Nothing is drawn of it: for a light that a body must not stand in the way of.
// It names a colour all the same, or the card complains at every shadow.
export const none=()=>new T.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(2.,2.,2.,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'})
