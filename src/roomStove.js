import * as T from 'three'
import {V,TAU,WOOD,CLOTH,CLAY,METAL,BEATEN,EMBER,KNIT,BARK,PAPER,CHECK,GLAZE,TIN,Model,Sheet,model,at,curve,noise,strip,stuff,hearts,clamp,lerp} from './roomKit.js'
import {breath,tone,heard} from './sound.js'
import {scrape,chime} from './knock.js'
import {turned} from './clasp.js'

// The iron stoves. A real opening with a brick-lined box behind it, wood that
// chars and falls to embers, a door that breathes on the fire, a damper that
// calms it. It sinks on its own but never needs looking after.
const {sin,cos,PI,min,max,abs,random}=Math,UP=V(0,1,0)
const hx=-2.88,IRON=0x2f2d2d,CAST=0x3b3735,BRASS=0xb98a45,COPPER=0xb4623a
export const between=(a,b)=>a+random()*(b-a)

export function ironwork(){return {c:CAST,kind:METAL,r:.62,m:.3}}
const brass={c:BRASS,kind:METAL,r:.34,m:.42}

function body(A){
 const m=new Model(),cast=(o={})=>({c:CAST,kind:METAL,r:.62,m:.28,...o}),soot=(p,n)=>1-.45*clamp((p.y-1.02)*9,0,1)*(p.z>-1.4?1:0)
 // Feet, sole plate, moulded skirt.
 for(const a of [-1,1])for(const b of [-1,1])m.tube([[hx+a*.375,.43,-1.721+b*.27],[hx+a*.42,.36,-1.721+b*.3],[hx+a*.405,.28,-1.721+b*.295],[hx+a*.445,.236,-1.721+b*.33]],t=>.036-.013*sin(t*PI)+.006*(t>.85?1:0),{...cast(),n:20})
 m.box(1.024,.034,.773,{...cast(),bevel:.012,at:[hx,.404,-1.721]}).box(.97,.026,.72,{...cast(),bevel:.01,at:[hx,.434,-1.721]})
 // Flanks with a raised field and a cast edelweiss.
 for(const s of [-1,1]){
  m.box(.036,.62,.69,{...cast({c:0x34302f}),at:[hx+s*.438,.755,-1.715]})
  for(const z of [-2.02,-1.41])m.box(.02,.52,.032,{...cast(),bevel:.007,at:[hx+s*.462,.755,z]})
  for(const y of [.5,1.01])m.box(.02,.032,.61,{...cast(),bevel:.007,at:[hx+s*.462,y,-1.715]})
  for(let j=0;j<8;j++){const a=j*TAU/8,r=j%2?.052:.078;m.ball(1,{...cast({c:0x47423f}),steps:12,rows:8,size:[.009,.011+.004*(j%2),r*.55],turn:[a,0,0],at:[hx+s*.461,.755+sin(a)*-r*.55,-1.715+cos(a)*r*.55]})}
  m.ball(.014,{...cast({c:0x5b5047}),steps:12,rows:8,at:[hx+s*.462,.755,-1.715]})
 }
 m.box(.9,.62,.03,{...cast({c:0x272525}),at:[hx,.755,-2.045]})
 // Front plate with the fire mouth and the ash drawer below it.
 const front=new T.Shape();front.moveTo(-.457,.446);front.lineTo(.457,.446);front.lineTo(.457,1.064);front.lineTo(-.457,1.064);front.closePath()
 const hole=(x0,y0,x1,y1,r)=>{const p=new T.Path();p.moveTo(x0+r,y0);p.lineTo(x1-r,y0);p.quadraticCurveTo(x1,y0,x1,y0+r);p.lineTo(x1,y1-r);p.quadraticCurveTo(x1,y1,x1-r,y1);p.lineTo(x0+r,y1);p.quadraticCurveTo(x0,y1,x0,y1-r);p.lineTo(x0,y0+r);p.quadraticCurveTo(x0,y0,x0+r,y0);front.holes.push(p)}
 hole(-.315,.672,.315,.964,.03);hole(-.3,.482,.3,.598,.008)
 m.slab(front,.036,{...cast(),bevel:.004,at:[hx,0,-1.387],shade:soot})
 for(const s of [-1,1])for(let i=0;i<5;i++)m.ball(.0105,{...brass,steps:12,rows:6,size:[1,1,.55],at:[hx+s*.431,.5+.128*i,-1.368]})
 // Firebrick, blackened toward the top, and the grate the wood lies on.
 const r=noise(A?3:9),brick=(w,h,d,p)=>m.box(w,h,d,{c:0x8d6a50,kind:CLAY,r:.95,bevel:.006,at:p,shade:q=>{const k=1-.72*clamp((q.y-.7)*3.6,0,1);return [k*r(.9,1),k*.94,k*.9]}})
 for(let j=0;j<3;j++)for(let i=0;i<3;i++)brick(.226,.103,.05,[hx-.226+i*.228+(j%2?.03:-.02),.712+j*.106,-1.985])
 for(const s of [-1,1])for(let j=0;j<3;j++)for(let i=0;i<2;i++)brick(.05,.103,.27,[hx+s*.35,.712+j*.106,-1.84+i*.275+(j%2?.02:-.02)])
 m.box(.74,.02,.6,{...cast({c:0x151313}),at:[hx,1.026,-1.7]}).box(.72,.03,.62,{...cast({c:0x1a1817}),at:[hx,.644,-1.69]})
 // Top plate with an open ring, rail brackets, collar.
 const top=new T.Shape(),W=.512,D=.396,R=.035;top.moveTo(-W+R,-D);top.lineTo(W-R,-D);top.quadraticCurveTo(W,-D,W,-D+R);top.lineTo(W,D-R);top.quadraticCurveTo(W,D,W-R,D);top.lineTo(-W+R,D);top.quadraticCurveTo(-W,D,-W,D-R);top.lineTo(-W,-D+R);top.quadraticCurveTo(-W,-D,-W+R,-D)
 const ring=new T.Path();ring.absarc(-.235,-.045,.116,0,TAU,true);top.holes.push(ring)
 m.slab(top,.038,{...cast({r:.5}),bevel:.007,curve:40,turn:[-PI/2,0,0],at:[hx,1.0895,-1.715],shade:p=>{const d=Math.hypot(p.x-hx-.175,p.z+1.566);return 1+.28*Math.exp(-(((d-.13)/.035)**2))-.25*Math.exp(-(((Math.hypot(p.x-hx+.235,p.z+1.67)-.13)/.03)**2))}})
 for(const d of [.125,.098])m.ring(d,.0022,{...cast({c:0x55504b}),steps:56,sides:6,turn:[PI/2,0,0],at:[hx+.175,1.1085,-1.566]})
 m.ring(.121,.0035,{...cast({c:0x5a534d}),steps:56,sides:8,turn:[PI/2,0,0],at:[hx-.235,1.1085,-1.67]})
 for(const s of [-1,1]){m.tube([[hx+s*.45,1.084,-1.33],[hx+s*.451,1.08,-1.28],[hx+s*.451,1.072,-1.226]],.0135,{...cast()});m.ball(.021,{...brass,at:[hx+s*.497,1.071,-1.222]});m.lathe([[0,-.012],[.021,-.012],[.024,0],[.021,.012],[0,.012]],{...cast(),turn:[0,0,PI/2],steps:20,at:[hx+s*.451,1.071,-1.222]})}
 m.rod([hx-.49,1.071,-1.222],[hx+.49,1.071,-1.222],.0125,{...brass,steps:20})
 // The flue: folded sheet with a lock seam, collars and a blued patch low down.
 const heat=p=>{const k=clamp((p.y-1.1)/.8,0,1),b=Math.exp(-(((p.y-1.42)/.16)**2));return [1.05-.25*b,.98-.12*b,.92+.35*b].map(v=>v*lerp(.82,1,k))}
 m.lathe([[.1215,1.1],[.1215,2.55],[.1215,4.65]],{c:0x35323a,kind:METAL,r:.55,m:.3,steps:44,at:[hx,0,-1.9],shade:heat})
 for(const [y,q] of [[1.108,.15],[1.86,.13],[2.7,.13],[3.55,.13],[4.16,.13]])m.lathe([[.1205,0],[q,.004],[q+.004,.012],[q+.002,.04],[q-.004,.054],[.1205,.06]],{...cast({c:0x4a4340}),steps:44,at:[hx,y,-1.9]})
 m.box(.012,3.4,.006,{...cast(),at:[hx+.05,2.9,-1.9+.112],turn:[0,.4,0]})
 // Bark, ash and splinters that fell where wood is fed in.
 for(let i=0;i<46;i++){const x=hx+r(-.5,1.24),z=x>hx+.62?-1.74+r(.02,.34):-1.36+r(.03,.25),on=x<hx+.64;m.box(r(.006,.03),r(.002,.006),r(.004,.012),{c:[0x4a3323,0x6b4a2d,0xb98f5c,0x35271d][i%4],kind:i%4===2?WOOD:BARK,r:.95,bevel:.001,steps:1,at:[x,(on?.2285:.1085)+.002,z],turn:[r(-.2,.2),r(0,6),r(-.2,.2)]})}
 for(let i=0;i<70;i++){const w=r(.002,.008);m.box(w,.0016,w*r(.5,1.2),{c:[0x8b857c,0x6d6862,0xa29a8d][i%3],kind:CLAY,r:1,bevel:.0004,steps:1,at:[hx+r(-.36,.4),.2282,-1.365+r(0,1)**2*.2],turn:[0,r(0,6),0]})}
 // Lime bedding fills the joints between the hearthstones.
 m.box(1.3,.05,1.26,{c:0x4d4740,kind:CLAY,r:1,at:[hx,.183,-1.742]})
 return m.mesh('Cast stove · body')
}

function flames(h){
 const K=11,g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1,1,1).translate(0,.5,0),r=noise(h.n+21),w=[],k=[]
 g.setIndex(q.index);g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv)
 for(let i=0;i<K;i++){w.push(hx+lerp(-.24,.24,(i+.5)/K)+r(-.03,.03),.672+r(0,.03),-1.69+r(-.13,.11));k.push(r(0,40),r(.6,1.08),r(.13,.2))}
 g.setAttribute('foot',new T.InstancedBufferAttribute(new Float32Array(w),3));g.setAttribute('way',new T.InstancedBufferAttribute(new Float32Array(k),3));g.instanceCount=K
 const u={clock:hearts.clock,level:{value:.5},low:{value:1}}
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,
  vertexShader:`attribute vec3 foot,way;uniform float level,clock;varying vec2 st;varying vec2 id;varying float tall;
   void main(){st=uv;id=way.xy;tall=clamp(level*1.15-.12*way.y+.05*sin(clock*2.3+way.x),0.,1.25)*way.y;
    vec4 o=modelMatrix*vec4(foot,1.);vec3 side=normalize(cross(vec3(0.,1.,0.),cameraPosition-o.xyz));
    o.xyz+=side*position.x*way.z*(1.05+.35*tall)+vec3(0.,position.y*(.05+.29*tall),0.);gl_Position=projectionMatrix*viewMatrix*o;}`,
  fragmentShader:`uniform float clock;varying vec2 st;varying vec2 id;varying float tall;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){float x=(st.x-.5)*2.,y=st.y,t=clock*1.7+id.x;
    float a=n(vec2(x*1.4+id.x,y*2.1-t)),b=n(vec2(x*3.3-id.x,y*4.6-t*1.9));
    x+=(a-.5)*1.15*y+(b-.5)*.42*y;
    float w=pow(1.-y,.72)*(.78-.25*exp(-y*9.))*(.75+.5*a);
    float d=w-abs(x)+(b-.5)*.22;
    float f=smoothstep(.0,.42,d)*smoothstep(.0,.07,y)*smoothstep(.02,.16,tall);
    float hot=clamp(f*(1.25-y*.95)+.18*a,0.,1.);
    vec3 c=mix(vec3(1.25,.22,.025),vec3(2.5,1.02,.18),smoothstep(.18,.62,hot));c=mix(c,vec3(3.1,2.15,.92),smoothstep(.66,1.,hot));
    c+=vec3(.03,.07,.3)*(1.-smoothstep(.02,.16,y))*f;
    gl_FragColor=vec4(c*f*.4,f*.55);if(f<.01)discard;}`}))
 m.name='glow of the stove';m.frustumCulled=false;m.renderOrder=6;m.userData.level=u.level
 return m
}

// A split log: one bark side, two or three cleft faces, checked ends.
export function billet(seed,L=.49,R=.066){
 const r=noise(seed),m=new Model(),N=22,rows=9,a0=r(0,6),wedge=r(.72,1.05),g=new T.BufferGeometry(),P=[],U=[],I=[],parts=[[],[]]
 const ring=t=>{const o=[];for(let j=0;j<=N;j++){const u=j/N*TAU,x=cos(u),y=sin(u);let k=R*(1+.05*sin(u*3+a0)+.03*sin(u*7+a0*2+t*2));if(seed%3){const c=y*-1;if(c>.16)k*=(.16+(c-.16)*(1-wedge*.92))/c;const e=x*.86+y*-.5;if(seed%3===2&&e>.3)k*=.3/e*1.02}o.push([x*k+.004*sin(t*5+a0),y*k+.006*sin(t*3.1+a0)])}return o}
 for(const bark of [1,0]){
  const m2=new T.BufferGeometry(),p=[],n=[],uv=[],ix=[]
  for(let i=0;i<=rows;i++){const c=ring(i/rows);c.forEach(([x,y],j)=>{p.push(x,y,(i/rows-.5)*L+(i%rows?0:.004*sin(j*2.1+a0)));uv.push(i/rows*L*.9+a0,j/N*.35)})}
  const hyp=c=>Math.hypot(...c)>R*.9,mid=ring(.5)
  for(let i=0;i<rows;i++)for(let j=0;j<N;j++){const skin=hyp(mid[j])&&hyp(mid[j+1]);if(!!bark!==skin)continue;const k=i*(N+1)+j;ix.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  m2.setAttribute('position',new T.Float32BufferAttribute(p,3));m2.setAttribute('uv',new T.Float32BufferAttribute(uv,2));m2.setIndex(ix);m2.computeVertexNormals()
  if(ix.length)m.put(m2,bark?{c:seed%4?0x6a5140:0xb5a892,kind:BARK,r:.96}:{c:0xd3a066,kind:WOOD,r:.88,keepUv:true,shade:q=>.92+.1*sin(q.x*300)})
 }
 // Growth rings on both cut ends.
 for(const e of [-1,1]){
  const c=ring(e>0?1:0),G=new T.BufferGeometry(),p=[],n=[],uv=[],ix=[],C=[]
  for(let k=0;k<=5;k++)c.forEach(([x,y],j)=>{p.push(x*k/5,y*k/5,e*L/2+e*.004*sin(j*2.1+a0)*(k===5?1:0));n.push(0,0,e);uv.push(x*k*.5,y*k*.5)})
  for(let k=0;k<5;k++)for(let j=0;j<N;j++){const o=k*(N+1)+j,q=[o,o+N+1,o+N+2,o,o+N+2,o+1];ix.push(...(e>0?q:q.reverse()))}
  G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('normal',new T.Float32BufferAttribute(n,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setIndex(ix)
  m.put(G,{c:0xd9ab74,kind:WOOD,r:.9,keepUv:true,shade:q=>{const d=Math.hypot(q.x,q.y)/R;return .72+.2*sin(d*46)*.5+.16*d-(d>.9?.45:0)-(abs(Math.atan2(q.y,q.x)-1.1-a0%1)<.09&&d>.25?.35:0)}})
 }
 if(seed%4===1)m.ball(.012,{c:0x7b5234,kind:BARK,size:[1,.7,1.4],at:[R*.2,R*.93,L*.12]})
 return m
}

// What has fallen through the grate: a cold grey bed right up to the walls of the
// pan, higher under the fire, with cinders, a few nails from old boards, and a
// hollow for every shovel that was taken out.
function cinders(level,dug,n){
 const m=new Model(),r=noise(n+61),k=.34+.9*level,X=.2775,Z0=-.4175,Z1=-.004,NX=84,NZ=62
 // Soft lumps of any size, the same for a stove every time.
 const at=(i,j)=>{const q=sin(i*127.1+j*311.7+n*74.7)*43758.5453;return q-Math.floor(q)},soft=x=>x*x*(3-2*x)
 const lump=(x,z,f)=>{x=x*f+9;z=z*f+9;const i=Math.floor(x),j=Math.floor(z),u=soft(x-i),v=soft(z-j);return lerp(lerp(at(i,j),at(i+1,j),u),lerp(at(i,j+1),at(i+1,j+1),u),v)}
 const top=(x,z)=>{
  const wall=min(X-abs(x),z-Z0,Z1-z),q=x+.02*lump(z,x,11),big=lump(x,z,9),mid=lump(q,z,24),fine=lump(z,x,70)
  // It drops in heaps under the gaps of the grate and slides down their sides.
  const heap=.5+.5*sin(x*31+2.4*big+n),back=clamp((-.06-z)/.3,0,1)
  let y=(.007+.013*big+.012*back+.009*heap*(.4+.6*back)+.0095*mid)*k*(.62+.38*clamp(wall/.05,0,1))+.0042*fine
  for(let i=0;i<dug;i++){const dx=(x-[.02,-.13,.15][i])/.078,dz=(z+[.12,.15,.17][i])/.085,d=Math.sqrt(Math.sqrt(dx**4+dz**4)*Math.hypot(dx,dz))+.3*(mid-.5);y=lerp(.0035+.002*fine,y,T.MathUtils.smoothstep(d,.62,1.12))+.009*k*Math.exp(-(((d-1.22)/.2)**2))*(.4+big)}
  return -.0475+max(.0012,min(.0505,y))}
 const g=new T.PlaneGeometry(1,1,NX,NZ),p=g.attributes.position
 for(let i=0;i<p.count;i++){const x=p.getX(i)*2*X,z=lerp(Z0,Z1,.5-p.getY(i));p.setXYZ(i,x,top(x,z),z)}
 g.computeVertexNormals()
 // Hollows hold the dark, crests are bleached.
 const pit=(x,z,d)=>top(x,z)-(top(x+d,z)+top(x-d,z)+top(x,z+d)+top(x,z-d))/4
 m.put(g,{c:0x77776f,kind:CLAY,r:1,shade:q=>{const v=clamp(.88+72*pit(q.x,q.z,.011)+38*pit(q.x,q.z,.034),.3,1.5),e=.86+.28*lump(q.x,q.z,130),w=lump(q.z,q.x,17);return [v*e*(.97+.07*w),v*e*(.97+.04*w),v*e]}})
 // Clinker: small lumps that did not burn to dust, pale or black.
 const bit=(w,o)=>{const x=r(-.265,.265),z=r(-.405,-.02),b=new T.IcosahedronGeometry(1,w>.009?1:0),q=b.attributes.position,s=r(0,9);for(let j=0;j<q.count;j++){const x=q.getX(j),y=q.getY(j),z=q.getZ(j),e=1+.24*sin(x*3.1+s)*sin(z*2.7+s*2)+.14*sin(y*5+s);q.setXYZ(j,x*e,y*e,z*e)}b.computeVertexNormals();m.put(b,{kind:CLAY,r:1,...o,size:[w*r(.9,1.6),w*r(.5,.8),w*r(.7,1)],at:[x,top(x,z)+w*.2,z],turn:[r(-.4,.4),r(0,6),r(-.3,.3)]})}
 for(let i=0;i<95;i++)bit(r(.0014,.0042)*(i%11?1:1.7),{c:[0x93938a,0x7e7e76,0x34343a,0xabaaa1,0x5d5d58][i%5]})
 // Charcoal: burnt through, cracked across, one side bleached.
 for(let i=0;i<9;i++)bit(r(.010,.021),{c:0x1d1b1f,kind:BARK,r:.94,shade:(p,u)=>u.y>.5?1.5+2.2*lump(p.x,p.z,190):1})
 for(let i=0;i<4;i++){const x=r(-.24,.24),z=r(-.36,-.05),y=top(x,z)+.003,a=r(0,6),l=r(.018,.027),c=cos(a)*l,d=sin(a)*l,e=r(-.003,.005);m.tube([[x-c,y,z-d],[x,y+(i%2?.004:0),z],[x+c,y+e,z+d]],.0014,{c:0x3b2a22,kind:METAL,r:.85,m:.12,n:7,sides:6}).ball(.0031,{c:0x3b2a22,kind:METAL,r:.85,m:.12,steps:8,rows:5,at:[x+c,y+e,z+d]})}
 return m
}

export function stoves(kit){
 const {homes,hands,world,sound,game,s,tell}=kit,fires={}
 for(const h of [homes.A,homes.B]){
  const A=h.id==='A',id=h.id
  // Everything the batch drew here is replaced, bar the flagstones.
  strip(h.batch('hearth/iron'),[[-9,-9,-9,9,9,9]]);strip(h.batch('hearth/glow'),[[-9,-9,-9,9,9,9]]);strip(h.batch('hearth/plain'),[[-9,-9,-9,9,9,9]])
  strip(h.batch('hearth/larch'),[[-9,-9,-9,9,9,9]]);strip(h.batch('hearthPot/plain'),[[-9,-9,-9,9,9,9]]);strip(h.batch('hearthPot/iron'),[[-9,-9,-9,9,9,9]])
  const base=h.batch('hearth/iron'),here=()=>h.stove(),frame=kit.fix(h,body(A),base);frame.userData.surface='iron'
  const fire=fires[id]={level:.62,want:.6,air:1,logs:[.42,.16],ash:.35,dug:0,out:false,mouth:h.p(hx,.79,-1.62),at:h.p(hx,.76,-1.7),h}
  const licks=kit.fix(h,flames(h),base),light=h.lights[0]

  // ── Embers and what burns on them ─────────────────────────────────────
  const bed=kit.stand(h,[hx,.66,-1.69],0,model(m=>{
   const r=noise(h.n+5),g=new T.SphereGeometry(1,48,20,0,TAU,0,PI/2),p=g.attributes.position
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.1*sin(x*7+h.n)*cos(z*6)+.06*sin(x*17-z*13);p.setXYZ(i,x*k*.31,y*.05*k+.004*sin(x*31)*sin(z*27)*y,z*k*.2)}
   g.computeVertexNormals();m.put(g,{kind:EMBER,r:.95})
   for(let i=0;i<78;i++){const a=r(0,6.3),d=Math.sqrt(r(0,1)),w=r(.013,.042);m.box(w,w*r(.5,.9),w*r(.6,1.2),{kind:EMBER,r:.95,bevel:w*.2,steps:1,at:[cos(a)*d*.3,.046*(1-d*d)+.004,sin(a)*d*.195],turn:[r(0,3),r(0,3),r(0,3)]})}
  }).mesh('ember bed'))
  const slots=[[[-.02,.075,.02],[.05,.12,.02]],[[.04,.105,-.07],[-.1,-.22,-.04]],[[0,.16,-.03],[.06,.34,.05]]].map(([p,t],i)=>{
   const mat=stuff({charred:.4}),mesh=billet(h.n*7+i+2,.42,.056).mesh('burning wood',mat),g=new T.Group();g.position.set(...p);g.rotation.set(t[0],PI/2+t[1],t[2]);g.add(mesh);g.visible=false;bed.add(g);mesh.userData.trim=true;return {g,char:mat.userData.own.charred,x:p[0]}
  })
  // Logs keep their slot. Each one goes from bark to char to a red shell.
  const lay=()=>slots.forEach((o,i)=>{const b=fire.logs[i];o.g.visible=b!=null;if(b==null)return;o.char.value=clamp(b*1.15,0,1);const k=1-.55*max(0,b-.45)/.55;o.g.scale.set(k,k,1-.18*b);o.g.position.y=[.075,.105,.16][i]-.05*b})
  const feed=(n=0)=>{const i=[0,1,2].find(i=>fire.logs[i]==null);if(i==null)return false;fire.logs[i]=n;lay();return true}
  const free=()=>fire.logs.filter(b=>b!=null).length<3
  const sparks=(n=9,k=1)=>{world.emit('spark',{at:fire.mouth,n,dir:V(0,1,0),speed:1.1*k,spread:.55,box:V(.2,.03,.08)});breath(between(1900,3300),.09*hands.near(fire.at),.06,0,1.4,hands.pan(fire.at));for(let i=0;i<3;i++)breath(between(2200,5200),.07*hands.near(fire.at),.018,.03+random()*.22,1.8,hands.pan(fire.at));heard('crackle')}
  fire.stir=sparks
  fire.catch=()=>{fire.out=false;fire.want=.5;fire.level=max(fire.level,.12);if(!fire.logs.some(b=>b!=null))fire.logs[0]=.3;lay();sparks(7,.7);tell('fire',.8,fire.at)}
  fire.douse=()=>{fire.level=0;fire.out=true;world.emit('steam',{at:fire.mouth,n:16,dir:V(0,1,0),speed:.9,spread:.7,size:2.4});world.emit('smoke',{at:fire.mouth,n:7,dir:V(0,1,0),speed:.5,spread:.4,size:2});breath(1500,.3*hands.near(fire.at),1.1,0,.6,hands.pan(fire.at));hands.store(embers)}
  const burnUp=(o,hit)=>{
   const r=o.burns
   if(r.log){if(!free())return false;feed(0);world.emit('spark',{at:fire.mouth,n:8,dir:V(0,1,0),speed:.9,spread:.6,box:V(.15,.02,.06)});hands.knock('bark','iron',.55,.4,hands.pan(fire.at),hands.near(fire.at));setTimeout(()=>tell('fire',.8,fire.at),240)}
   else{fire.flare=max(fire.flare||0,r.flare||.5);if(r.smoke)world.emit('smoke',{at:fire.mouth,n:14,dir:V(0,1,0),speed:.5,spread:.5,size:1.6,color:r.smoke});sparks(5,.7);tell(r.sound||'fire',.7,fire.at)}
   hands.vanish(o);hands.store(embers);return true
  }
  const embers=kit.press(id+' embers',h,bed,{material:'bark',when:here,cursor:'open',reach:2.4,
   sign:()=>fire.out?null:'blow',
   act:()=>{if(fire.out)return;breath(620,.2,.7,0,.5);fire.flare=max(fire.flare||0,.75);setTimeout(()=>sparks(7,.8),260)},
   accepts:o=>{if(fire.out)return o.flame?.lit?'light':null;if(o.tool==='tongs')return o.brand!=null?(free()?'throw':null):fire.logs.some(b=>b!=null)?'turn':null;if(o.burns)return !o.burns.log||free()?'throw':null;if(o.tool==='poker')return 'strike';if(o.tool==='shovel'&&!o.load)return 'sweep';if(o.flame&&!o.flame.lit&&!o.vessel)return 'light';return null},
   accept:o=>{if(fire.out){if(o.tool==='tongs'&&o.brand!=null){feed(o.brand);o.grasp(null)}fire.catch();return true}if(o.tool==='tongs')return fire.pinch(o);if(o.burns)return burnUp(o);if(o.tool==='poker')return fire.poke(o);if(o.tool==='shovel'){o.scoop('ember',fire.at);sparks(6,.6);return true}if(o.flame){o.flame.set(true);hands.store(o);return true}return false},
   watered:(n,kind)=>{fire.wet=(fire.wet||0)+n;if(random()<.4)world.emit('steam',{at:fire.mouth,n:3,dir:V(0,1,0),speed:.7,spread:.5,size:1.7});breath(between(3000,5200),.16*hands.near(fire.at),.2,0,.7,hands.pan(fire.at));fire.level*=1-min(.9,n*4);if(fire.wet>.5){fire.wet=0;fire.douse()}return true},
   keep:()=>[...[0,1,2].map(i=>fire.logs[i]==null?-1:Math.round(fire.logs[i]*100)/100),Math.round(fire.level*100)/100,fire.out?1:0,Math.round(fire.ash*100)/100,fire.dug],
   restore:k=>{if(k){fire.logs=k.slice(0,3).map(b=>b<0?null:b);fire.level=k[3];fire.out=!!k[4];fire.ash=k[5]??.35;fire.dug=k[6]||0}else{fire.logs=[.42,.16,null];fire.level=.62;fire.out=false;fire.ash=.35;fire.dug=0}lay()},
   dawn:()=>{fire.out=false;fire.logs=[.5,null,null];fire.level=.4;fire.ash=min(1,fire.ash+.12);fire.dug=max(0,fire.dug-1);lay();hands.store(embers)}})
  // The tongs lift out the log that has burned longest, and lay it back where there is room.
  fire.pinch=o=>{
   hands.knock('iron','bark',.4,.2,hands.pan(fire.at),hands.near(fire.at));o.jab=.6
   if(o.brand!=null){if(!free())return false;feed(o.brand);o.grasp(null);sparks(8,.9)}
   else{let i=-1;fire.logs.forEach((b,j)=>{if(b!=null&&(i<0||b>fire.logs[i]))i=j});if(i<0)return false;o.grasp(fire.logs[i]);fire.logs[i]=null;lay();sparks(12,1);fire.level*=.86}
   hands.store(embers);return true}
  fire.poke=o=>{fire.flare=max(fire.flare||0,.6);sparks(13,1.2);hands.knock('iron','bark',.45,.5,hands.pan(fire.at),hands.near(fire.at));o.jab=1;for(const q of slots)if(q.g.visible)q.g.rotation.z+=between(-.09,.09);return true}

  // ── The barred door ───────────────────────────────────────────────────
  const door=kit.stand(h,[hx-.383,.815,-1.357],0,model(m=>m.in(at([.383,0,0]),()=>{
   const f=new T.Shape(),W=.372,H=.19;f.moveTo(-W+.03,-H);f.lineTo(W-.03,-H);f.quadraticCurveTo(W,-H,W,-H+.03);f.lineTo(W,H-.03);f.quadraticCurveTo(W,H,W-.03,H);f.lineTo(-W+.03,H);f.quadraticCurveTo(-W,H,-W,H-.03);f.lineTo(-W,-H+.03);f.quadraticCurveTo(-W,-H,-W+.03,-H)
   const o=new T.Path(),w=.292,y0=-.105,y1=.096;o.moveTo(-w,y0);o.lineTo(w,y0);o.lineTo(w,y1);o.bezierCurveTo(w*.6,y1+.052,-w*.6,y1+.052,-w,y1);o.closePath();f.holes.push(o)
   m.slab(f,.03,{c:0x393533,kind:METAL,r:.56,m:.3,bevel:.005,curve:24,at:[0,0,.012]})
   m.tube([[-w-.012,y0-.012,.03],[0,y0-.012,.03],[w+.012,y0-.012,.03],[w+.013,0,.03],[w+.012,y1+.004,.03],[w*.5,y1+.045,.03],[0,y1+.058,.03],[-w*.5,y1+.045,.03],[-w-.012,y1+.004,.03],[-w-.013,0,.03]],.0055,{...ironwork(),c:0x55504c,closed:true,n:90})
   for(let j=-3;j<=3;j++)m.rod([j*.083,y0-.01,.008],[j*.083,y1+.045*(1-(j/3.6)**2)+.006,.008],.0088,{...ironwork(),steps:12})
   m.rod([-w-.006,-.005,.008],[w+.006,-.005,.008],.006,{...ironwork(),steps:10})
   for(const s of [-1,1])for(const v of [-1,1])m.ball(.009,{...brass,steps:12,rows:6,size:[1,1,.6],at:[s*(W-.026),v*(H-.026),.028]})
   for(const v of [-1,1]){m.box(.07,.032,.012,{...ironwork(),at:[-W+.03,v*.12,.03]});m.rod([-W-.011,v*.12-.03,.006],[-W-.011,v*.12+.03,.006],.013,{...ironwork(),steps:16})}
   // Coiled grip, so a warm handle never burns.
   m.box(.03,.075,.014,{...brass,at:[W-.024,-.005,.03]});m.rod([W-.024,-.005,.03],[W-.024,-.005,.062],.0085,brass)
   m.tube([[W-.024,.03,.064],[W-.024,-.002,.066],[W-.022,-.07,.072],[W-.022,-.098,.07]],t=>.0085+.003*sin(t*PI)+.0014*sin(t*150),{...brass,n:90})
  })).mesh('Stove door'))
  const leaf=kit.hinge(id+' stove door',h,door,{min:-2.05,max:0,mass:1.5,friction:1.7,material:'iron',size:.5,latchAt:0,latched:true,creak:'iron',creakEvery:.2,when:here,sounds:{latch:'metal',unlatch:'metal'},knob:{at:[.732,-.036,.068],axis:[0,1,0],out:[0,0,1],r:.011,as:'bar'},
   accepts:o=>o.burns||o.tool==='poker'||o.tool==='tongs'||o.flame&&!o.vessel?embers.accepts(o):null,
   accept:o=>{if(o.burns?.log&&leaf.value>-.6){leaf.latched=false;leaf.goal=leaf.min;hands.physics.movers.add(leaf);leaf.moving=true;tell('metal',.5,fire.at);const pick=o;setTimeout(()=>{if(hands.held===pick)burnUp(pick)},330);return true}return embers.accept(o)},
   watered:(...a)=>embers.watered(...a)})
  leaf.big=true

  // ── Ash drawer, damper, loose ring ────────────────────────────────────
  const pan=kit.stand(h,[hx,.54,-1.375],0,model(m=>{
   m.box(.592,.11,.018,{...ironwork(),bevel:.005,at:[0,0,.006]}).box(.5,.055,.008,{...ironwork(),c:0x4b4643,bevel:.003,at:[0,.006,.017]})
   m.rod([0,.004,.014],[0,.004,.042],.008,brass).lathe([[0,0],[.017,.002],[.021,.01],[.017,.019],[0,.022]],{...brass,turn:[PI/2,0,0],at:[0,.004,.038],steps:24})
   m.box(.56,.004,.42,{...ironwork(),at:[0,-.05,-.21]});for(const x of [-.28,.28])m.box(.004,.06,.42,{...ironwork(),at:[x,-.022,-.21]});m.box(.56,.06,.004,{...ironwork(),at:[0,-.022,-.42]})
  }).mesh('Ash drawer'),cinders(.35,0,h.n).mesh('ash'))
  const ash=pan.children[1];ash.userData.live=true
  const rake=(k,dug)=>{ash.geometry.dispose();ash.geometry=cinders(k,dug,h.n).geometry();rake.ash=k;rake.dug=dug};rake.ash=.35;rake.dug=fire.dug=0
  const slide=kit.slide(id+' ash drawer',h,pan,{along:V(0,0,1),max:.3,mass:1.1,friction:1.4,material:'iron',size:.4,when:here,creak:'iron',creakEvery:.12,
   shape:(R,t)=>[R.ColliderDesc.cuboid(.296,.055,.012).setTranslation(0,0,.006),R.ColliderDesc.cuboid(.28,.012,.2).setTranslation(0,-.03,-.21),R.ColliderDesc.cuboid(.021,.021,.024).setTranslation(0,.004,.036)],knob:{at:[0,.004,.049],out:[0,0,1],r:.02,as:'pinch'},
   accepts:o=>o.tool==='shovel'?o.load?'throw':fire.ash>.06&&slide.value>.12?'sweep':null:null,
   accept:o=>{if(o.load){o.empty();fire.ash=min(1,fire.ash+.12);fire.dug=max(0,fire.dug-1)}else{o.scoop('ash',pan.getWorldPosition(V()));fire.ash=max(0,fire.ash-.22);fire.dug=min(3,fire.dug+1)}hands.store(embers);return true},
   stopped:(e,v)=>{if(v>.3)world.emit('dust',{at:pan.localToWorld(V(0,.02,-.15)),n:5,speed:.2,spread:.8,color:0xb5aea4,box:V(.15,0,.08)})}})
  const key=kit.stand(h,[hx+.088,1.47,-1.812],[0,PI/4,0],model(m=>{
   m.lathe([[0,-.012],[.026,-.012],[.028,-.004],[.024,.004],[0,.004]],{...ironwork(),turn:[PI/2,0,0],steps:24}).rod([0,0,0],[0,0,.052],.006,ironwork())
   m.tube([[-.056,0,.052],[-.02,.0,.055],[.02,0,.055],[.056,0,.052]],t=>.0085+.0014*sin(t*120),{...brass,n:60})
  }).mesh('Flue damper'))
  const damper=kit.hinge(id+' flue damper',h,key,{axis:V(0,0,1).applyAxisAngle(UP,PI/4+h.yaw),min:0,max:1.5708,start:.35,mass:.7,friction:3,material:'iron',size:.2,small:true,cursor:'turn',creak:'iron',when:here,knob:{at:[0,0,.0535],axis:[1,0,0],out:[0,0,1],r:.0088,as:'bar'},
   changed:v=>{fire.air=lerp(1.25,.5,v/1.5708)},rested:()=>tell('metal',.18,fire.at)})
  const plate=kit.loose(id+' hob ring',h,kit.stand(h,[hx-.235,1.0915,-1.67],0,model(m=>{
   m.lathe([[0,-.004],[.1,-.004],[.11,0],[.1135,.006],[.1135,.014],[.109,.0175],[.05,.0165],[.046,.011],[.018,.011],[.015,.0165],[0,.0165]],{...ironwork(),c:0x413d3b,r:.5,steps:56})
   m.box(.034,.0045,.012,{...ironwork(),c:0x5b5450,at:[0,.0165,0]})
  }).mesh('Hob ring')),{material:'iron',mass:1.6,shape:'can',when:here,hold:[.23,-.27,-.5],
   placed(){const p=h.local(this.root.position);if(Math.hypot(p.x-hx+.235,p.z+1.67)<.17&&p.y>1&&p.y<1.2){this.root.position.copy(this.home.p);this.root.quaternion.copy(this.home.q);this.body.setTranslation(this.home.p,false);this.body.setRotation(this.home.q,false);tell('ironLid',.5,this.root.position)}}})
  plate.taken=()=>{if(plate.root.position.distanceTo(plate.home.p)<.03){tell('ironLid',.4,plate.root.position);sparks(4,.7)}}
  fire.cover=plate

  // How hot a spot is: over the open ring, on the plate, before the door.
  fire.hob=p=>{const l=h.local(p);if(abs(l.x-hx)>.53||abs(l.z+1.715)>.42||l.y<1.08||l.y>1.2)return 0;return fire.level*(.62+.5*Math.exp(-(((l.x-hx-.175)**2+(l.z+1.566)**2)/.03))+.4*(plate.root.position.distanceTo(plate.home.p)>.05?Math.exp(-(((l.x-hx+.235)**2+(l.z+1.67)**2)/.02)):0))}
  const place=world.fires.find(f=>f.id==='stove'+id)
  Object.assign(place,{at:fire.at,r:.3,lit:()=>here()&&!fire.out&&fire.level>.05,douse:fire.douse})

  // ── Every frame, only when someone is near enough to see it ────────────
  let pop=1,smokeIn=0
  world.rules.push((dt,t)=>{
   const on=here()
   const open=clamp(-leaf.value/2,0,1),n=fire.logs
   if(on&&h.far<40){
    let f=0
    for(let i=0;i<3;i++){const b=n[i];if(b==null)continue;f+=[.4,.27,.2][i]*min(1,b*9+.1)*(1-.75*T.MathUtils.smoothstep(b,.68,1));if(!fire.out)n[i]=b+dt*.0017*fire.air;if(n[i]>=1){n[i]=null;fire.ash=min(1,fire.ash+.1);lay();if(h.near)sparks(10,.8);hands.store(embers)}}
    if(!fire.out&&(fire.lay=(fire.lay||0)-dt)<0){fire.lay=1.5;lay()}
    fire.flare=max(0,(fire.flare||0)-dt*.22)
    fire.want=fire.out?0:(.24+f)*lerp(.72,1.12,(fire.air-.5)/.75)+.1*open+.35*fire.flare
    fire.level+=(fire.want-fire.level)*(1-Math.exp(-dt*(fire.want>fire.level?.8:.35)))
   }
   const lv=on?clamp(fire.level,0,1.3):0
   licks.userData.level.value=max(0,(lv-.24)*1.5);licks.visible=lv>.27
   // Quenched coals and the light they throw take a breath or two to go.
   fire.glow??=lv;fire.glow+=(lv-fire.glow)*(1-Math.exp(-dt*(lv<fire.glow?1.9:5)));if(fire.glow<.004&&lv<=0)fire.glow=0
   const spill=fire.glow*(.72+.4*open)
   hearts.fire.value[h.n].set(h.p(hx+.07,.87,-1.25+.1*open).x,h.root.position.y+.87,h.p(hx+.07,.87,-1.25+.1*open).z,on?min(1.15,spill*1.15):0)
   const wall=h.root.userData.hearth;if(wall)wall.value=hearts.fire.value[h.n].w
   light.intensity=(light.userData.full??0)*min(1.2,.1*min(1,fire.glow*9)+.95*spill)*(1+.05*sin(t*7.3+h.n)+.03*sin(t*19.1)+.02*sin(t*31))
   if(!h.near||!on)return
   ash.visible=fire.ash>.02&&slide.value>.003;if(ash.visible&&(abs(rake.ash-fire.ash)>.012||rake.dug!==fire.dug))rake(fire.ash,fire.dug)
   if((pop-=dt*(.4+lv*1.4))<0){pop=between(.35,1.9);if(lv>.12){const k=between(.2,1);breath(between(1500,5200),.045*k*(1+open)*hands.near(fire.at),between(.012,.03),0,1.7,hands.pan(fire.at));if(random()<.2){tone(between(150,260),.02*k,.05,0,120,hands.pan(fire.at));if(open>.2&&random()<.6)world.emit('spark',{at:fire.mouth,n:3,dir:V(sin(h.yaw)*.6,1,cos(h.yaw)*.6),speed:.9,spread:.5,box:V(.16,.02,.05)})}}}
   // Closed down hard with the door open, a stove sulks into the room.
   if(open>.3&&fire.air<.68&&lv>.2&&(smokeIn-=dt)<0){smokeIn=.32;world.emit('smoke',{at:h.p(hx+between(-.25,.25),1.0,-1.3),n:1,dir:V(0,1,0),speed:.2,spread:.2,size:1.6})}
  })
  // Banged iron rings a little and shakes down soot.
  const pipe=kit.stand(h,[hx,2.1,-1.9],0);const skin=new T.Mesh(new T.CylinderGeometry(.128,.128,1.8,20),new T.MeshBasicMaterial({visible:false}));skin.userData.trim=false;pipe.add(skin)
  kit.press(id+' flue',h,pipe,{material:'iron',when:here,sign:()=>null,
   shape:R=>[R.ColliderDesc.cylinder(.75,.126)],
   act:hit=>{const p=hit?.point||pipe.position;chime(between(176,188),.5,'pan',hands.pan(p),hands.near(p));setTimeout(()=>chime(between(120,132),.2,'pan',hands.pan(p),hands.near(p)),130);world.emit('dust',{at:p,n:6,dir:V(0,-1,0),speed:.3,spread:.5,color:0x1c1a19})},
   accepts:o=>['iron','brass','bone'].includes(o.material)||o.tool?'strike':null,accept:(o,hit)=>{hands.get(id+' flue').act(hit);world.emit('dust',{at:h.p(hx,1.2,-1.75),n:9,dir:V(0,-1,0),speed:.3,spread:.9,color:0x1c1a19});return true}})

  // A low wrought cradle keeps the pile from walking across the floor.
  kit.fix(h,model(m=>{for(const z of [-2.2,-1.89]){m.tube([[-2.228,.5,z],[-2.212,.47,z],[-2.203,.4,z],[-2.202,.2,z],[-2.2,.128,z],[-2.1,.1165,z],[-1.906,.1165,z],[-1.71,.1165,z],[-1.614,.128,z],[-1.612,.2,z],[-1.61,.4,z],[-1.6,.47,z],[-1.584,.5,z]],.0072,{...ironwork(),n:70});for(const s of [-1,1])m.ball(.0125,{...ironwork(),at:[-1.906+s*.323,.505,z],steps:16,rows:12})}
   for(const x of [-2.2,-1.613])m.rod([x,.21,-2.2],[x,.21,-1.89],.0062,ironwork())
   const r=noise(h.n+31);for(let i=0;i<60;i++)m.box(r(.004,.03),r(.0015,.005),r(.003,.01),{c:[0x4a3323,0x6b4a2d,0xb98f5c,0x35271d][i%4],kind:i%4===2?WOOD:BARK,r:.95,bevel:.0008,steps:1,at:[-1.906+r(-.36,.36),.1095,-2.02+r(-.3,.42)],turn:[r(-.15,.15),r(0,6),r(-.15,.15)]})
  }).mesh('Log cradle'),h.batch('hearth/larch'))
  // ── Firewood ──────────────────────────────────────────────────────────
  let n=0
  for(let j=0;j<3;j++)for(let i=0;i<4-j;i++,n++){
   const seed=h.n*13+n+3,g=kit.stand(h,[-2.131+i*.15+j*.075,.107+.088+j*.127,-2.046+.02*sin(seed*3)],[0,.05*sin(seed*7),seed*1.7],billet(seed))
   const t=kit.loose(id+' log '+(n+1),h,g,{material:'bark',mass:.95,when:here,burns:{log:true},fuel:true,returns:1,hold:[.27,-.3,-.62],gripTurn:new T.Quaternion().setFromEuler(new T.Euler(.18,PI/2-.35,0)),dusty:true,shade:.5})
   t.knocked=(v,under)=>{if(v>1.2)world.emit('chip',{at:t.root.position,n:3,dir:UP,speed:.5,spread:.8,color:0x5d4430,size:.7,floor:t.root.position.y-.06})}
  }
 }
 kit.fires=fires
 kit.fireAt=p=>{for(const id in fires){const f=fires[id];if(f.h.stove()){const v=f.hob(p);if(v)return {f,v}}}return null}
 irons(kit);hob(kit);line(kit);matches(kit)
 return fires
}

// ── Poker, shovel and tongs on a little stand ───────────────────────────────
function irons(kit){
 const {homes,hands,world,tell}=kit
 for(const h of [homes.A,homes.B]){
  const id=h.id,on=()=>h.stove()&&h.home(5),spot=[-2.29,.2265,-1.36]
  strip(h.batch('home/iron'),[[-2.5,.1,-2.1,-1.95,1.3,-1.4]]);strip(h.batch('home/larch'),[[-2.5,.6,-2.1,-1.95,1.3,-1.4]])
  const stand=kit.fix(h,model(m=>m.in(at(spot),()=>{
   m.lathe([[0,0],[.07,0],[.074,.004],[.068,.012],[.03,.018],[.012,.028],[0,.028]],{...ironwork(),steps:32}).rod([0,.02,0],[0,.655,0],.0075,ironwork())
   m.tube([[0,.65,0],[0,.69,.006],[0,.715,.024],[0,.7,.044],[0,.68,.034]],.0062,ironwork())
   m.ring(.058,.0052,{...ironwork(),turn:[PI/2,0,0],at:[0,.6,0]})
   for(let j=0;j<3;j++){const a=j*TAU/3+.35;m.rod([0,.6,0],[cos(a)*.057,.6,sin(a)*.057],.0045,ironwork());m.tube([[cos(a)*.058,.6,sin(a)*.058],[cos(a)*.076,.594,sin(a)*.076],[cos(a)*.087,.604,sin(a)*.087],[cos(a)*.086,.617,sin(a)*.086]],.0042,ironwork())}
  })).mesh('Fire iron stand'),h.batch('home/iron'))
  stand.userData.surface='iron'
  stand.userData.when=on
  const shaft=(m,L)=>{m.tube([[0,.006,0],[.012,.0,0],[.0135,-.014,0],[0,-.024,0],[-.0135,-.014,0],[-.012,0,0]],.0034,{...ironwork(),closed:true,n:30});m.lathe([[0,0],[.0095,.004],[.0115,.02],[.009,.045],[.0105,.078],[.008,.092],[0,.094]],{c:0xb0713c,kind:WOOD,r:.5,at:[0,-.12,0],steps:20});m.rod([0,-.118,0],[0,-L,0],.0052,{...ironwork(),steps:12});m.lathe([[0,0],[.009,.002],[.009,.012],[0,.014]],{...brass,at:[0,-.13,0],steps:18})}
  const make={
   poker:m=>{shaft(m,.5);m.tube([[0,-.49,0],[0,-.512,0],[0,-.535,.003],[0,-.548,.02]],t=>.0062-.004*t,ironwork());m.tube([[0,-.5,.001],[0,-.503,.018],[0,-.492,.032]],t=>.0052-.0026*t,ironwork())},
   shovel:m=>{shaft(m,.43);const g=new Sheet(12,14,{thick:.003}).shape((u,v)=>{const x=(u-.5)*2;return [x*(.036+.012*v),-.425-.135*v,.004+.02*abs(x)**3*(1-.3*v)-.006*v+(v<.08?.012*(1-v/.08):0)]}).geometry;m.put(g,{...ironwork(),c:0x3a3533,shade:p=>1-.35*clamp((-p.y-.47)*9,0,1)})},
   tongs:m=>{m.lathe([[0,-.012],[.012,-.01],[.014,0],[.012,.01],[0,.012]],{...brass,turn:[PI/2,0,0],at:[0,-.12,0],steps:20});m.tube([[0,.006,0],[.012,.0,0],[.0135,-.014,0],[0,-.024,0],[-.0135,-.014,0],[-.012,0,0]],.0034,{...ironwork(),closed:true,n:30}).lathe([[0,0],[.0095,.004],[.0115,.02],[.009,.045],[.0105,.078],[.008,.092],[0,.094]],{c:0xb0713c,kind:WOOD,r:.5,at:[0,-.12,0],steps:20});for(const s of [-1,1]){m.tube([[s*.004,-.125,0],[s*.017,-.22,0],[s*.021,-.36,0],[s*.008,-.485,0]],.0048,ironwork());m.lathe([[0,-.003],[.013,-.002],[.014,.002],[0,.004]],{...ironwork(),turn:[0,0,PI/2],at:[s*.0075,-.492,0],steps:18})}}
  }
  Object.keys(make).forEach((k,j)=>{
   const a=j*TAU/3+.35,g=kit.stand(h,[spot[0]+cos(a)*.087,spot[1]+.604,spot[2]+sin(a)*.087],0,model(make[k]).mesh('Fire '+k))
   const peg=hands.peg(id+' iron hook '+j,h.p(spot[0]+cos(a)*.087,spot[1]+.601,spot[2]+sin(a)*.087),{yaw:h.yaw,r:.12,material:'iron',when:()=>on(),takes:t=>!!t.tool&&t.size<.8})
   const t=kit.loose(id+' '+k,h,g,{material:'iron',mass:.6,when:on,hang:V(0,-.009,0),startPeg:peg,hold:[.2,-.02,-.42],hand:[.205,-.165,-.42],grip:'shaft',gripAt:[0,-.072,0],gripAxis:[0,-1,0],gripTurn:turned([0,-1,0],[-.28,.46,-.84],[0,0,1],[0,1,0]),small:true})
   t.tool=k
   t.tick=dt=>{if(t.jab>0){t.jab=max(0,t.jab-dt*2.4);t.root.position.addScaledVector(V(-sin(kit.walk.data.yaw),-.25,-cos(kit.walk.data.yaw)),sin(t.jab*PI*2)*.05)}}
   if(k==='tongs'){
    // A burning log held out between the jaws lights whatever it is held to.
    const mat=stuff({charred:.8}),brand=billet(h.n*5+3,.25,.04).mesh('brand',mat);brand.position.set(0,-.485,0);brand.rotation.y=PI/2;brand.visible=false;brand.userData.trim=true;g.add(brand)
    const f=kit.world.flame(g,{at:V(-.07,-.485,.034),size:.05,light:1,range:2.2,lit:false,onChange:v=>{if(!v&&t.brand!=null)world.emit('smoke',{at:f.world,n:6,dir:UP,speed:.3,spread:.3,size:1})}})
    t.brand=null;t.grasp=(b,quiet)=>{t.brand=b;brand.visible=b!=null;mat.userData.own.charred.value=clamp((b??0)*1.15,.35,1);t.flame=b!=null?f:null;f.set(b!=null,quiet)}
    t.sign='turn';t.use=()=>{hands.knock('iron','iron',.35,.2);t.jab=.6;if(f.lit)world.emit('spark',{at:f.world,n:6,dir:UP,speed:.5,spread:.8})}
    t.keep=()=>t.brand;t.restore=b=>t.grasp(b??null,true)
   }
   if(k==='poker'){t.sign=(_,hit)=>hit&&hit.distance<1.8&&!hit.thing?.accepts?'strike':null;t.use=hit=>{if(!hit)return;t.jab=.8;hands.knock('iron',hit.surface||'stone',.5,.4,hands.pan(hit.point));hit.thing?.knocked?.(1.5,'iron',t)}}
   if(k==='shovel'){
    // Carries an ember to a wick, or ash to wherever it is wanted.
    const load=model(m=>{const r=noise(4);for(let i=0;i<9;i++)m.box(r(.014,.026),r(.012,.02),r(.014,.024),{kind:EMBER,r:.95,bevel:.004,steps:1,at:[r(-.024,.024),-.49+r(-.04,.03),.012+r(0,.01)],turn:[r(0,3),r(0,3),0]})}).mesh('embers')
    const grey=model(m=>{const r=noise(6);m.ball(1,{c:0x87877f,kind:CLAY,r:1,size:[.034,.05,.014],at:[0,-.49,.008],shade:p=>.8+.3*sin(p.x*260)*sin(p.y*230+1)});for(let i=0;i<14;i++){const w=r(.004,.012);m.box(w,w*r(.5,.9),w*.5,{c:i%4?0xa5a59d:0x1c1a1e,kind:CLAY,r:1,bevel:w*.12,steps:1,at:[r(-.022,.022),-.49+r(-.036,.034),.019],turn:[r(-.4,.4),r(-.4,.4),r(0,6)]})}}).mesh('ash')
    for(const o of [load,grey]){o.visible=false;o.userData.trim=true;g.add(o)}
    const f=t.flame=kit.world.flame(g,{at:V(0,-.49,.02),size:.026,light:.7,range:1.7,lit:false,onChange:v=>{if(!v&&t.load==='ember'){t.load='ash';show()}}})
    const show=()=>{load.visible=t.load==='ember';grey.visible=t.load==='ash'}
    t.scoop=(kind,p)=>{t.load=kind;t.warm=80;f.set(kind==='ember');show();hands.scrape('iron',.5,.3);if(kind==='ash')world.emit('dust',{at:p,n:8,dir:UP,speed:.25,spread:.8,color:0xb5aea4})}
    t.empty=(p=g.localToWorld(V(0,-.49,0)))=>{const ash=t.load==='ash';world.emit(ash?'dust':'spark',{at:p,n:ash?14:9,dir:V(0,-1,0),speed:.3,spread:.7,color:ash?0xb0a99e:undefined});t.load=null;f.set(false,true);show();breath(1200,.09,.2,0,.8)}
    t.sign=(_,hit)=>t.load?'throw':null
    t.use=hit=>{if(!t.load)return;const p=hit?.point;const kind=t.load;if(p&&hit.distance<2.2){t.empty(p.clone().addScaledVector(UP,.05));world.mark(kind==='ash'?'flour':'soot',p,hit.normal,.09,kind==='ash'?0x9b948a:0x1b1512)}else t.empty()}
    const keep=t.tick;t.tick=dt=>{keep(dt);if(t.load==='ember'){t.warm-=dt;if(t.warm<0)f.set(false)}}
    t.thrown=()=>{if(t.load)t.empty()}
   }
  })
 }
}

// ── What stands on the hob ──────────────────────────────────────────────────
export function warmth(kit){
 // Any vessel on a hot plate comes to the boil, whichever lane made it.
 const {world,hands,tell}=kit,bubble=new Map()
 world.rules.push((dt,t)=>{
  if(!kit.homes.A.near&&!kit.homes.B.near)return
  for(const o of world.vessels){
   if(!o.shown||o.root.position.distanceToSquared(kit.camera.position)>90)continue
   const v=o.vessel,on=v.level>.03&&!o.held?kit.fireAt(o.root.position):null,goal=on?clamp(on.v*1.25,0,1):0
   o.temp??=o.startTemp||0
   o.temp+=(goal-o.temp)*(1-Math.exp(-dt*(goal>o.temp?.055*(1.5-.6*v.level):.012)))
   if(v.level<=.03)o.temp=Math.min(o.temp,.2)
   if(o.temp<.42)continue
   const boil=clamp((o.temp-.78)/.16,0,1)
   if((o.puff=(o.puff||0)-dt*(.5+3.2*boil))<0){o.puff=between(.18,.5);const p=o.root.localToWorld(V(v.centre[0],v.rim+.01,v.centre[1]));world.emit('steam',{at:p,n:1+(boil>.6?1:0),dir:UP,speed:.24+.22*boil,spread:.3,size:v.radius*9*(o.lidded?.6:1),box:V(v.radius*.5,0,v.radius*.5)})}
   if(boil>.05){v.wave=max(v.wave,.16*boil);if((o.blub=(o.blub||0)-dt)<0){o.blub=between(.05,.17)/boil;const p=o.root.position;tone(between(170,420),.014*boil*hands.near(p),.05,0,between(300,640),hands.pan(p),.004)}
    if((o.sim=(o.sim||0)-dt)<0){o.sim=.62;tell('simmer',.24*boil,o.root.position)}}
   o.boils?.(boil,dt,t)
  }
 })
 // A finger on the inside of a pot. Steam from a hot drink rises in the hand.
}

function hob(kit){
 const {homes,hands,world,tell}=kit
 // Faggio keeps soup in an earthen pot. The copper lid lifts with the boil.
 {
  const h=homes.A,g=kit.stand(h,[hx+.175,1.109,-1.566],0,model(m=>{
   const out=curve([[.1,0],[.118,.008],[.13,.036],[.157,.095],[.164,.155],[.152,.222],[.123,.285],[.119,.31],[.13,.332],[.128,.345]],34),inn=curve([[.128,.345],[.114,.343],[.108,.314],[.112,.28],[.141,.22],[.152,.155],[.145,.09],[.11,.03],[0,.022]],26)
   m.lathe([[0,.003],...out],{c:0x5c2c17,r:.2,kind:GLAZE,glaze:[5,3,.345],steps:56})
   m.lathe(inn,{c:0x5d3420,r:.3,steps:48})
   for(const s of [-1,1])m.tube([[s*.142,.245,-.034],[s*.176,.262,-.03],[s*.197,.268,0],[s*.176,.262,.03],[s*.142,.245,.034]],t=>.0125+.002*sin(t*PI),{c:0x8a4728,r:.42,kind:CLAY})
  }).mesh('Earthen pot'))
  const pot=kit.loose('A soup pot',h,g,{material:'ceramic',mass:2.4,shape:'tub',wall:.02,when:h.stove,hold:[.02,-.4,-.62],box:new T.Box3(V(-.164,0,-.164),V(.164,.345,.164)),holds:o=>o===lid})
  world.vessel(pot,{radius:.113,floor:.024,rim:.326,level:.62,liquid:'soup'});pot.startTemp=.86;pot.rattle=true
  const lidMesh=model(m=>{
   m.lathe(curve([[.126,0],[.13,.004],[.127,.011],[.112,.017],[.07,.034],[.024,.041],[0,.042]],26),{c:COPPER,kind:BEATEN,r:.33,m:.5,steps:52}).lathe([[0,.036],[.066,.029],[.108,.012],[.12,-.004],[.117,-.006],[.104,.008],[0,.032]],{c:0xb9aea2,kind:METAL,r:.4,m:.4,steps:48})
   m.lathe([[0,.04],[.012,.041],[.008,.05],[.01,.056],[.019,.062],[.021,.07],[.016,.078],[0,.08]],{...brass,steps:28})
  }).mesh('Pot lid'),lg=kit.stand(h,[hx+.175,1.109+.345,-1.566],0,lidMesh)
  const lid=kit.loose('A pot lid',h,lg,{material:'brass',mass:.42,shape:'can',when:h.stove,hold:[.21,-.21,-.46],grip:'knob',gripAt:[0,.070,0],gripAxis:[0,1,0],box:new T.Box3(V(-.13,-.006,-.13),V(.13,.08,.13))})
  lid.startNest=['A soup pot',0,.3455,0,0,0,0,1]
  const lidOn=lid.taken;lid.taken=()=>{lidOn?.();if(pot.temp>.4){world.emit('steam',{at:pot.root.localToWorld(V(0,.34,0)),n:9,dir:UP,speed:.5,spread:.5,size:2});breath(1700,.1*hands.near(pot.root.position),.35,0,.6)}tell('ironLid',.5,lid.root.position);world.emit('drop',{at:lid.root.position,n:4,dir:V(0,-1,0),speed:.2,spread:.5,floor:pot.root.position.y+.2})}
  pot.accepts=o=>o===lid?'fold':o.herb?'throw':null
  pot.accept=o=>{
   if(o===lid){kit.fit(lid,pot,V(0,.3455,0),new T.Quaternion().setFromAxisAngle(UP,random()*6),'ironLid');return true}
   // A bunch gives a pinch, anything smaller goes in whole.
   if(o.herb){if(o.stem)o.shook=1,o.shed(6);else hands.vanish(o);pot.season(o.herb);return true}
  }
  pot.season=herb=>{if(lid.nest?.on===pot){tell('sprinkle',.4,pot.root.position);return}
   pot.scent=herb;pot.vessel.wave=max(pot.vessel.wave,.4);world.emit('steam',{at:pot.root.localToWorld(V(0,.36,0)),n:6,dir:UP,speed:.4,spread:.4,color:{pepper:0xe8c0a8,lavender:0xd9d3e6}[herb]||0xdfe6d2});world.emit('drop',{at:pot.root.localToWorld(V(0,.26,0)),n:3,dir:UP,speed:.5,spread:.4,color:0xb5702c,floor:pot.root.position.y+.25});tell('sprinkle',.7,pot.root.position);tell('spill',.3,pot.root.position)}
  lid.placed=on=>{if(on===pot){kit.unnest(lid);kit.nest(lid,pot,V(0,.3455,0),new T.Quaternion().setFromAxisAngle(UP,random()*6));tell('ironLid',.6,lid.root.position)}}
  // At a rolling boil the lid lifts, taps and lets the steam out sideways.
  let tap=0
  pot.boils=(b,dt)=>{
   pot.lidded=lid.nest?.on===pot
   if(!pot.lidded){if(random()<dt*2*b)world.emit('drop',{at:pot.root.localToWorld(V(between(-.06,.06),.27,between(-.06,.06))),n:1,dir:UP,speed:.7,spread:.4,color:0xb5702c,floor:pot.root.position.y+.25});return}
   const L=lid.nest;L.k=max(0,(L.k||0)-dt*3.4)
   if(b>.3&&(tap-=dt)<0){tap=between(.09,.42)/b;L.k=between(.4,1);L.d=random()<.5?-1:1;chime(between(980,1120),.05*L.k*b,'pan',hands.pan(lid.root.position),hands.near(lid.root.position));if(random()<.4){const a=between(0,6.3);world.emit('steam',{at:pot.root.localToWorld(V(cos(a)*.14,.35,sin(a)*.14)),n:2,dir:V(cos(a),.6,sin(a)),speed:.4,spread:.2,size:1.1})}}
   L.lift=.007*sin(L.k*PI);L.rock=.035*sin(L.k*PI)*L.d
  }
 }
 // Sole has an enamel kettle. Its lid stays on and the spout sings.
 {
  const h=homes.B,g=kit.stand(h,[hx+.175,1.109,-1.566],[0,-.6,0],model(m=>{
   const blue=p=>{const f=sin(p.x*410+p.y*230)*sin(p.y*370-p.z*290)*sin(p.z*330+p.x*150);return f>.42?[3.4,3,2.3]:1-.2*clamp((.05-p.y)*18,0,1)}
   m.lathe(curve([[.108,.002],[.124,.006],[.131,.03],[.128,.08],[.112,.13],[.082,.162],[.068,.17]],34),{c:0x1d3f56,r:.2,steps:56,shade:blue}).lathe([[0,.004],[.11,.002]],{c:0x231d1a,r:.8,steps:48})
   m.ring(.069,.0032,{c:0x18242c,r:.3,steps:48,sides:8,turn:[PI/2,0,0],at:[0,.1705,0]}).lathe([[.0675,.17],[.064,.1735],[.03,.186],[.012,.189],[0,.189]],{c:0x1d3f56,r:.2,steps:44,shade:blue})
   m.lathe([[0,.187],[.008,.188],[.006,.197],[.014,.204],[.014,.212],[0,.217]],{c:0x1a1513,r:.4,steps:24})
   m.tube([[0,.055,-.112],[0,.075,-.152],[0,.118,-.176],[0,.158,-.196],[0,.17,-.212]],t=>.022-.0115*t,{c:0x1d3f56,r:.2,shade:blue,sides:16,n:30,caps:false}).ring(.0105,.0022,{c:0x12202a,r:.3,sides:6,steps:20,turn:[-.9,0,0],at:[0,.1705,-.2125]})
   for(const s of [-1,1]){m.box(.012,.03,.022,{c:0x1b2c38,r:.3,at:[s*.107,.138,0],turn:[0,0,s*-.5]})}
  }).mesh('Enamel kettle'))
  // The wire turns in its ears, so the kettle hangs plumb and tips under it.
  const bail=model(m=>{
   for(const s of [-1,1])m.tube([[s*.113,0,0],[s*.118,.054,0],[s*.1,.116,0],[s*.05,.151,0]],.0042,{c:0x9b9288,kind:METAL,r:.35,m:.4})
   m.lathe([[0,-.05],[.0085,-.048],[.0125,-.02],[.013,0],[.0125,.02],[.0085,.048],[0,.05]],{c:0x9a5a2e,kind:WOOD,r:.5,turn:[0,0,PI/2],at:[0,.152,0],steps:22})
  }).mesh('Kettle bail'),plumb=V(),back=new T.Quaternion()
  bail.position.y=.146;g.add(bail)
  const t=kit.loose('B kettle',h,g,{material:'tin',mass:1.1,shape:'can',when:h.stove,hold:[.16,-.36,-.55],hand:[.205,-.04,-.58],grip:'bail',gripPart:bail,gripRest:new T.Quaternion(),gripAt:[0,.152,0],gripAxis:[1,0,0],hang:V(0,.302,0),box:new T.Box3(V(-.131,0,-.131),V(.131,.3,.131)),pourTilt:1.05})
  world.vessel(t,{radius:.062,floor:.02,rim:.166,level:.7,spout:.15,fills:true});t.vessel.tip=[0,.171,-.216];t.startTemp=.7;t.rattle=true
  t.tick=dt=>{
   let up=0;if(t.held){plumb.copy(UP).applyQuaternion(back.copy(g.quaternion).invert());up=clamp(Math.atan2(plumb.z,plumb.y),-1.25,1.25)}
   if(bail.rotation.x!==up)bail.rotation.x=abs(up-bail.rotation.x)<.001?up:bail.rotation.x+(up-bail.rotation.x)*min(1,dt*24)}
  let sing=0
  t.boils=(b,dt)=>{
   t.lidded=true;const p=t.root.position,tip=t.root.localToWorld(V(0,.178,-.215))
   if(b>.25&&random()<dt*14*b)world.emit('steam',{at:tip,n:1,dir:V(0,.75,0).add(V(0,0,-.6).applyQuaternion(t.root.quaternion)),speed:.8*b,spread:.12,size:.8})
   if(b>.55&&(sing-=dt)<0){sing=.24;const k=(b-.5)*2,hz=1480+260*k;tone(hz*between(.997,1.004),.021*k*hands.near(p),.3,0,hz*1.004,hands.pan(p),.06);tone(hz*2.01,.004*k*hands.near(p),.28,0,hz*2.02,hands.pan(p),.06);heard('kettle')}
  }
 }
 copper(kit)
}

// ── Copper on the rail ──────────────────────────────────────────────────────
function copper(kit){
 const {homes,hands,world,tell}=kit,h=homes.A
 strip(h.batch('/iron'),[[-3.445,1.29,-.8,-3.3,2.02,.56],[-3.42,1.29,-.6,-3.33,2.075,-.5],[-3.42,1.29,-.12,-3.33,2.075,-.02],[-3.42,1.29,.35,-3.33,2.075,.45]])
 const sizes=[[.222,.062,331,1.65],[.178,.052,446,1.05],[.124,.042,622,.6]]
 const hooks=model(m=>{for(let j=0;j<3;j++)m.tube([[-3.375,2.06,-.544+.473*j],[-3.352,2.044,-.544+.473*j],[-3.352,2.012,-.544+.473*j],[-3.352,1.978,-.544+.473*j],[-3.334,1.966,-.544+.473*j],[-3.318,1.982,-.544+.473*j]],.0056,{...ironwork(),n:26})}).mesh('Pan hooks')
 kit.fix(h,hooks,h.batch('/iron'))
 sizes.forEach(([R,D,hz,mass],j)=>{
  const z=-.544+.473*j,L=[.235,.2,.165][j]
  // Built lying flat, handle toward -z, so it sets down on its base.
  const g=kit.stand(h,[-3.3,1.6,z],0,model(m=>{
   const scorch=p=>{const d=Math.hypot(p.x,p.z)/R;return p.y<.004?1-.72*T.MathUtils.smoothstep(1.02-d+.08*sin(Math.atan2(p.x,p.z)*5+j),.05,.55):1-.4*clamp((.028-p.y)*26,0,1)}
   const out=[[0,.0008],[R*.4,.0005],[R*.78,0],[R*.845,.0025],[R*.885,.012],[R*.95,D*.65],[R,D],[R+.004,D+.001],[R+.0045,D+.0035],[R,D+.0045]]
   const inn=[[R,D+.0045],[R-.003,D+.002],[R*.94,D*.62],[R*.87,.013],[R*.82,.0055],[R*.4,.004],[0,.004]]
   m.lathe(out,{c:[0xb8612f,0xc47c45,0xa8643b][j],kind:BEATEN,r:.31,m:.5,steps:60,shade:scorch}).lathe(inn,{c:0xc3ccd6,kind:TIN,r:.24,m:.46,steps:60,shade:p=>1-.16*clamp((R*.6-Math.hypot(p.x,p.z))*8,0,1)})
   // Three rivets hold a strap handle, forged to a ring.
   m.in(at([0,D*.72,-R*.93]),()=>{
    m.tube([[0,-.004,.012],[0,.006,-.03],[0,.022,-L*.45],[0,.028,-L*.88]],t=>.0125-.003*t,{...ironwork(),c:0x3a3431,flat:.45,n:26,sides:12}).ring(.0165,.0042,{...ironwork(),c:0x3a3431,turn:[PI/2,0,0],at:[0,.0285,-L*.88-.018]})
    for(const s of [-1,0,1])m.ball(.0052,{c:0xc98a55,kind:METAL,r:.35,m:.45,steps:12,rows:6,at:[s*.011,.004-abs(s)*.004,.016-abs(s)*.003]})
   })
   m.box(.036,.024,.004,{...ironwork(),c:0x3a3431,at:[0,D*.7,-R*.955]})
  }).mesh('Copper pan'))
  const hangAt=V(0,D*.72+.0285,-R*.93-L*.88-.018)
  const peg=hands.peg('A pan hook '+j,h.p(-3.334,1.972,z),{yaw:h.yaw+PI/2,r:.17,material:'iron',takes:t=>!!t.pan,when:()=>h.built()})
  const t=kit.loose('A copper pan '+(j+1),h,g,{material:'brass',mass,shape:'tub',wall:.012,hang:hangAt,hangTurn:new T.Quaternion().setFromEuler(new T.Euler(PI/2-.05,0,0)),startPeg:peg,hangLength:L+R,sail:.12,face:j===1?0:PI,hold:[.17,-.27,-.5],box:new T.Box3(V(-R,0,-R),V(R,D+.0045,R))})
  t.pan=true;t.rattle=true
  world.vessel(t,{radius:R*.88,floor:.006,rim:D*.95})
  const ring=(v=1)=>{const n=1-.18*(t.vessel?.level||0),p=t.root.position;chime(hz*n,.75*v,'pan',hands.pan(p),hands.near(p))}
  t.ring=ring;t.sign=()=>t.held&&t.vessel.level>.02?'pour':'ring'
  t.act=()=>{ring();if(t.peg){t.svx+=between(.45,.95)*(random()<.3?-1:1);t.svz+=between(.35,.7)*(random()<.5?-1:1)}}
  t.accepts=o=>o.tool||o.stick?'strike':null;t.accept=o=>{ring(1.3);if(o.tool)o.jab=.5;if(t.peg)t.svx+=.9;return true}
  t.knocked=v=>{if(v>.6)ring(min(1,v*.25))}
  // With something in it, it pours. Empty, a knuckle makes it sing.
  t.use=()=>{if(t.vessel.level>.02)t.pouring=true;else ring()}
 })
 // A swinging pan nudges its neighbour.
 world.rules.push(()=>{
  if(!h.near)return
  for(let j=0;j<2;j++){const a=hands.get('A copper pan '+(j+1)),b=hands.get('A copper pan '+(j+2));if(!a?.peg||!b?.peg)continue
   const d=(a.sz||0)-(b.sz||0);if(abs(d)>.34&&!a.touched){a.touched=1;b.svz=(b.svz||0)+a.svz*.4;a.svz*=-.4;b.ring(.4);setTimeout(()=>a.touched=0,240)}}
 })
}

// Wool and linen take up water, drip, and steam themselves dry by the fire.
export function soaks(kit,t,own,drip){
 const {hands,world}=kit
 t.wet=0
 t.watered=n=>{t.wet=min(1,t.wet+n*5);hands.store(t);return t.wet<.95}
 const keep=t.keep;t.keep=()=>[Math.round(t.wet*50)/50,keep?.()];t.restore=k=>{t.wet=k?.[0]||0;own.damp.value=t.wet}
 t.tick=dt=>{
  if(t.held&&(t.dipIn=(t.dipIn||0)-dt)<0){t.dipIn=.2
   for(const o of world.pools){const y=typeof o.y==='function'?o.y():o.y;if(y!=null&&t.root.position.y+t.box.min.y<y+.03&&Math.hypot(t.root.position.x-o.at.x,t.root.position.z-o.at.z)<o.r&&t.wet<.9){t.wet=1;kit.tell('water',.6,t.root.position);hands.store(t)}}
   for(const o of world.taps)if(o.on()&&t.root.position.y<o.at.y&&t.root.position.y>o.at.y-1.2&&Math.hypot(t.root.position.x-o.at.x,t.root.position.z-o.at.z)<.16)t.wet=min(1,t.wet+.25)
   if(world.sky().rain&&world.exposed(t.root.position,t))t.wet=min(1,t.wet+.03)}
  if(t.wet<=0||t.root.position.distanceToSquared(kit.camera.position)>80)return
  const k=world.heat(t.root.position)
  t.wet=max(0,t.wet-dt*(.002+.03*k));own.damp.value+=(t.wet-own.damp.value)*min(1,dt*2)
  if(k>.3&&t.wet>.08&&(t.fume=(t.fume||0)-dt)<0){t.fume=between(.3,.8)/(.4+k);world.emit('steam',{at:t.root.localToWorld(V(between(-.09,.09),drip,0)),n:1,dir:UP,speed:.16,spread:.3,size:1.3})}
  if(t.wet>.55&&(t.dribble=(t.dribble||1)-dt)<0){t.dribble=between(.5,1.7)/t.wet;const p=t.root.localToWorld(V(between(-.08,.08),drip-.1,0)),f=hands.cast(p,V(0,-1,0),2.4,{skip:t});world.emit('drop',{at:p,n:1,speed:.02,spread:.1,floor:f?f.point.y+.004:undefined});if(f&&world.heat(f.point)>.75){breath(4600,.03*hands.near(p),.12,.3,.8);world.emit('steam',{at:f.point,n:1,dir:UP,speed:.3,spread:.2})}else if(f&&random()<.4)world.mark('wet',f.point,f.normal,.035)}
  if(t.wet<=0)hands.store(t)
 }
}

// ── Cloth on the warming rail ───────────────────────────────────────────────
function line(kit){
 const {homes,hands,world}=kit
 for(const h of [homes.A,homes.B]){
  const id=h.id,pegs=[-.3,.02,.32].map((x,j)=>hands.peg(id+' rail '+j,h.p(hx+x,1.0835,-1.222),{yaw:h.yaw,r:.15,material:'cloth',when:h.stove,takes:t=>!!t.drapes}))
  const wetting=(t,own,drip)=>soaks(kit,t,own,drip)
  // Red check, as at the kneading board in the film. Sole's is blue.
  const W=.29,mat=stuff(),sheet=new Sheet(26,34,{thick:.0032,wide:W,long:.52})
  sheet.dress({c:h.id==='A'?0xa8261c:0x2b4a6e,kind:CHECK,r:.96})
  // Over a rail it hangs in two falls. Set down it lies folded in three.
  const hung=(u,v,o)=>{const L=.52,s=(v-.46)*L,a=clamp(s/.0165,-PI/2,PI/2),d=max(0,abs(s)-.026),side=Math.sign(s),pl=.006*sin(u*19)*min(1,d*9)+.004*sin(u*41+1)*min(1,d*7);return o.set((u-.5)*W*(1-.07*min(1,d*4)),.0192*cos(a)-.0165-d,.0192*sin(a)+side*(d*.045)+pl)}
  // Bunched in the fist by the middle of the hem, it falls in pleats. The lower it
  // hangs the later it follows the hand.
  const sway={x:0,z:0,vx:0,vz:0,yaw:0,sx:9,sz:9}
  const held=(u,v,o)=>{
   const x=(u-.5)*W,l=v*.52+.0001,d=Math.hypot(x,l),f=Math.atan2(x,l),e=max(0,d-.085),n=.007+.0085*min(1,d*30)+.0022*sin(f*15+d*40)+e*(.17+.066*sin(f*13+.7)+.026*sin(f*29+d*9)),a=f*2.15+.35
   const X=n*sin(a),Z=n*cos(a)*.8,Y=.032-Math.sqrt(max(0,d*d-min(d*d,X*X+Z*Z))),k=1.9*max(0,d-.07),p=sway.z*k,q=sway.x*k
   return o.set(X-Y*sin(p),Y*cos(p)*cos(q),Z+Y*sin(q))}
  // Three ways to be put down: loosely folded, dropped, or gathered in a heap.
  const lies=[
   (u,v,o)=>{const k=v*3,i=min(2,Math.floor(k)),f=k-i,x=i%2?1-f:f,rim=.004*sin(PI*x)*sin(u*15+i*2);return o.set((u-.5)*W+.006*(i-1)+.007*sin(x*5+i*2),.0028+i*.0052+(f>.92&&i<2?(f-.92)*.05:0)+max(0,rim),(x-.5)*.17+(u-.5)*.022*(i-1)+.005*sin(u*9+i*3))},
   (u,v,o)=>{const e=min(1,7*min(u,1-u,v,1-v)),a=v*25+2.1*sin(u*6+.5)+1.1*sin(u*13),h=.5+.5*sin(a),k=.5+.5*sin(u*19+2*sin(v*9+1));return o.set((u-.5)*W*.76+.016*sin(v*8+1)+.006*sin(v*19+u*5),.0026+e*(.0185*h**1.4+.0085*k*(1-.5*h)),(v-.5)*.215+.014*sin(u*7+v*4)+.0065*cos(a)*e)},
   (u,v,o)=>{const e=min(1,6*min(u,1-u,v,1-v)),p=u-.5,q=v-.5,c=p*p+q*q,a=p*21+q*15+2.4*sin(q*8+1)+1.3*sin(p*11),h=.5+.5*sin(a),k=.5+.5*sin(q*31-p*12+2*sin(p*9));return o.set(p*W*.66+q*.075+.008*sin(q*17)+.006*cos(a)*e,.0026+e*(.021*h**1.3*(1.2-1.6*c)+.011*k),q*.2-p*.05+.012*sin(p*9)+.005*cos(q*31)*e)}]
  // What is under it is felt once, when it has come to rest. It rides over a spoon
  // and falls over the edge of a table, so that no corner stands in the air.
  let FX=17,FZ=13;const bed=new Float32Array(33*25),gx=i=>(i/(FX-1)-.5)*.40,gz=j=>(j/(FZ-1)-.5)*.30,probe=V(),down=V(0,-1,0)
  const feel=(nx=17,nz=13)=>{FX=nx;FZ=nz;let n=0,flat=true;t.root.updateMatrixWorld(true)
   for(let j=0;j<FZ;j++)for(let i=0;i<FX;i++){const c=hands.cast(t.root.localToWorld(probe.set(gx(i),.05,gz(j))),down,.7,{skip:t}),y=bed[j*FX+i]=c?t.root.worldToLocal(probe.copy(c.point)).y:-.6;if(y>-.013)n++;if(abs(y)>.013)flat=false}
   // Only an edge or something under it is worth a closer look.
   return n>FX*FZ*.2&&(flat||nx>17||feel(33,25))}
  let way=0;const lay=V()
  const laid=(u,v,o)=>{
   lies[way](u,v,o);const a=clamp((o.x/.40+.5)*(FX-1),0,FX-1.001),b=clamp((o.z/.30+.5)*(FZ-1),0,FZ-1.001),i=a|0,j=b|0,k=j*FX+i,y=lerp(lerp(bed[k],bed[k+1],a-i),lerp(bed[k+FX],bed[k+FX+1],a-i),b-j)
   if(y>-.014){o.y+=clamp(y,-.013,.04);return o}
   let d=9,q=0;for(let m=0;m<FX*FZ;m++)if(bed[m]>-.014){const e=(gx(m%FX)-o.x)**2+(gz(m/FX|0)-o.z)**2;if(e<d){d=e;q=m}}
   // Over the edge the upper layer becomes the outer one.
   d=Math.max(.001,Math.sqrt(d)-.005);const X=gx(q%FX),Z=gz(q/FX|0),R=.013+o.y,e=min(PI/2,d/R),w=(.005+R*sin(e))/(d+.005);o.x=X+(o.x-X)*w;o.z=Z+(o.z-Z)*w;o.y=max(y+.003,bed[q]-.013+R*cos(e)-max(0,d-R*PI/2));return o}
  sheet.shape(hung);const cloth=sheet.mesh('Kitchen cloth',mat),g=kit.stand(h,[hx-.3,1.0835,-1.222],0,cloth)
  const t=kit.loose(id+' kitchen cloth',h,g,{material:'cloth',mass:.12,when:h.stove,hang:V(0,0,0),startPeg:pegs[0],hangLength:.16,sail:.02,shape:'box',box:new T.Box3(V(-W/2,-.0,-.085),V(W/2,.028,.085)),hold:[.19,-.075,-.52],grip:'shaft',gripAt:[0,-.022,0],gripAxis:[0,1,0],gripTurn:new T.Quaternion(),shade:.4})
  t.drapes=true;t.cloth=true
  const drape=dt=>{
   const now=t.peg?'hung':t.held||t.travel?'held':t.frozen||t.body?.isSleeping()?'laid':'down'
   if(now!==t.lies||now==='laid'&&lay.distanceToSquared(t.root.position)>1e-4){const was=t.lies,p=t.root.position
    if(now==='down'&&was==='laid')return
    if(now==='laid'){if((t.felt=(t.felt||0)+1)<90&&!feel())return;if(t.felt>=90)bed.fill(0);t.felt=0;lay.copy(p)}
    t.lies=now;t.clasp=t.shaped=null;sway.x=sway.z=sway.vx=sway.vz=0;sway.sx=9;sway.yaw=kit.walk.data.yaw
    // Where it lands decides how it lies, so it still lies like that tomorrow.
    if(now!=='held'){way=abs(Math.round(p.x*31)+Math.round(p.z*47))%3;sheet.shape(now==='hung'?hung:now==='laid'?laid:lies[way]);hands.shadow()}}
   if(now!=='held')return
   // Turning and setting off swing it, like a towel over an arm.
   const w=kit.walk.data,n=min(dt,.05),turn=clamp(Math.atan2(sin(w.yaw-sway.yaw),cos(w.yaw-sway.yaw))/max(.004,n),-6,6),ahead=-(w.vx*sin(w.yaw)+w.vz*cos(w.yaw));sway.yaw=w.yaw
   sway.vz+=(-34*sway.z-4.2*sway.vz-turn*9)*n;sway.vx+=(-34*sway.x-4.2*sway.vx+ahead*4)*n
   sway.z=clamp(sway.z+sway.vz*n,-.75,.75);sway.x=clamp(sway.x+sway.vx*n,-.5,.5)
   if(abs(sway.z-sway.sz)+abs(sway.x-sway.sx)>.004){sway.sz=sway.z;sway.sx=sway.x;sheet.shape(held)}}
  wetting(t,mat.userData.own,-.06);const tick=t.tick;t.tick=dt=>{drape(dt);tick(dt)}
  // Wiping: rub it over anything flat, the wet patch lifts and dust jumps.
  t.sign='sweep';t.use=hit=>{if(!hit)return;const p=hit.point;scrape('cloth',.7,.4,hands.pan(p));world.emit('dust',{at:p,n:4,dir:hit.normal,speed:.2,spread:.8});if(t.wet>.3){world.mark('wet',p,hit.normal,.09);t.wet=max(0,t.wet-.05)}hit.thing?.wiped?.(t)}

  // A pair of knitted mitts on one loop.
  const mm=stuff(),mitts=model(m=>{
   const col=h.id==='A'?0x635c51:0x46554a,band=h.id==='A'?0x8e3427:0xc99b4a
   for(const s of [-1,1])m.in(at([s*.042,-.03,s*.008],[.04*s,s*.35,s*.09]),()=>{
    const G=new T.SphereGeometry(1,26,22),p=G.attributes.position
    for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const v=(1-y)/2,w=v<.3?lerp(.74,1,v/.3):v>.75?Math.sqrt(max(0,1-((v-.75)/.25)**2)):1,rr=Math.hypot(x,z)||1;p.setXYZ(i,x/rr*.036*w*(rr>.01?1:0),-v*.19,z/rr*.0165*w*(rr>.01?1:0))}
    G.computeVertexNormals();const uv=G.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.17,uv.getY(i)*.19)
    m.put(G,{c:col,kind:KNIT,r:1,shade:q=>q.y>-.09&&q.y<-.075||q.y>-.108&&q.y<-.1?new T.Color(band).toArray().map((v,k)=>v/new T.Color(col).toArray()[k]):1})
    m.ball(1,{c:col,kind:KNIT,r:1,steps:16,rows:12,size:[.0125,.038,.0115],turn:[0,0,s*.62],at:[s*.037,-.093,.002]})
    m.lathe([[.026,-.002],[.0285,.0],[.0275,.02],[.0285,.036],[.0255,.038]],{c:band,kind:KNIT,r:1,size:[1.15,1,.62],at:[0,-.035,0],steps:26})
   })
   m.tube([[-.04,-.03,0],[-.02,-.008,0],[0,0,0],[.02,-.008,0],[.04,-.03,0]],.0021,{c:band,kind:KNIT,r:1})
  }).mesh('Knitted mitts',mm)
  const mt=kit.loose(id+' mitts',h,kit.stand(h,[hx+.32,1.0835,-1.222],0,mitts),{material:'wool',mass:.14,when:h.stove,hang:V(0,-.002,0),startPeg:pegs[2],hangLength:.14,sail:.04,hold:[.2,-.12,-.42],hand:[.17,-.075,-.46],grip:'knob',gripAt:[0,-.003,0],gripAxis:[0,1,0],upright:new T.Quaternion().setFromEuler(new T.Euler(-PI/2,0,0)),shade:.45})
  mt.drapes=true;wetting(mt,mm.userData.own,-.12)
  // Slapped together they lose their snow.
  mt.sign='shake';mt.use=()=>{hands.knock('wool','wool',.8,.25);world.emit(world.sky().snow>.3?'snow':'dust',{at:mt.root.position,n:8,dir:V(0,-.4,0),speed:.5,spread:.9});mt.wet=max(0,mt.wet-.15)}
 }
}

// ── Matches ─────────────────────────────────────────────────────────────────
function matches(kit){
 const {homes,hands,world}=kit
 for(const h of [homes.A,homes.B]){
  const id=h.id,col=id==='A'?0x9c3a25:0x2f5b56
  const g=kit.stand(h,[hx-.42,1.1095,-1.4],[0,.4,0],model(m=>{
   m.box(.058,.017,.036,{c:col,kind:PAPER,r:.8,bevel:.0012,at:[0,.0085,0]}).box(.0565,.0125,.03,{c:0xcbb48a,kind:PAPER,r:.9,bevel:.0008,at:[.0022,.0085,0]})
   for(const z of [-.0183,.0183])m.box(.054,.012,.0006,{c:0x3b2b26,kind:CLAY,r:1,bevel:.0002,steps:1,at:[0,.0085,z]})
   m.box(.036,.0005,.02,{c:0xe8d6a8,kind:PAPER,r:.8,bevel:.0002,steps:1,at:[0,.0172,0]});m.ball(1,{c:col,size:[.0065,.0008,.0065],steps:16,rows:8,at:[0,.0176,0]})
  }).mesh('Match box'),model(m=>{m.box(.0022,.046,.0022,{c:0xe2c48e,kind:WOOD,r:.9,bevel:.0004,steps:1,at:[0,.023,0]}).ball(.0024,{c:0x5a1e17,r:.8,size:[1,1.4,1],steps:12,rows:8,at:[0,.047,0]})}).mesh('match'))
  const stick=g.children[1];stick.position.set(.034,.012,.004);stick.rotation.z=-.5;stick.visible=false;stick.userData.trim=true
  const t=kit.loose(id+' matches',h,g,{material:'paper',mass:.05,when:h.stove,shape:'box',hold:[.13,-.13,-.36],small:true})
  const f=t.flame=world.flame(g,{at:V(.034+.024,.012+.043,.004),size:.034,light:1,range:2.3,lit:false,onChange:on=>{stick.visible=on;t.burn=on?17:0}})
  t.sign=()=>f.lit?'snuff':'strike'
  t.use=()=>{if(f.lit)return f.set(false);breath(3400,.16,.13,0,1.6);breath(5200,.08,.07,.03,1.2);setTimeout(()=>{if(t.held){f.set(true);t.burn=17;world.emit('spark',{at:f.world,n:4,dir:UP,speed:.4,spread:.8});world.emit('smoke',{at:f.world,n:2,dir:UP,speed:.2,spread:.2,size:.5})}},120)}
  t.shaken=0;t.tick=dt=>{if(f.lit&&(t.burn-=dt)<0)f.set(false);if(stick.visible)stick.scale.y=.35+.65*clamp(t.burn/17,0,1),f.at.set(.034+.024*stick.scale.y,.012+.043*stick.scale.y,.004)}
  t.freed=()=>{if(f.lit)setTimeout(()=>f.set(false),700)}
  t.knocked=v=>{if(v>.5)hands.knock('paper','wood',.2,.1)}
 }
}
