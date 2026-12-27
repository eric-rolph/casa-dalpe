import * as T from 'three'
import {eye,light} from '../daylight.js'
import {skin} from '../ware.js'

// What has no edge of its own: the flame, the steam, the thread of coffee, drops
// and crumbs, and the still faces of what is in a cup. Everything is made once,
// at the start, and only moved after that.
const {abs,cos,exp,hypot,max,min,sin,sqrt,PI}=Math,TAU=PI*2,V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils
const noise=`
 float airHash(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float airNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(airHash(i),airHash(i+vec3(1,0,0)),f.x),mix(airHash(i+vec3(0,1,0)),airHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(airHash(i+vec3(0,0,1)),airHash(i+vec3(1,0,1)),f.x),mix(airHash(i+vec3(0,1,1)),airHash(i+vec3(1,1,1)),f.x),f.y),f.z);}`
// Premultiplied: a flame adds nearly all of itself, steam covers a little.
const clear=(o,more={})=>new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,...more,...o,uniforms:{dayEye:light.dayEye,...o.uniforms}})
const quiet=(m,order)=>{m.userData.solid=false;m.userData.trim=true;m.frustumCulled=false;m.renderOrder=order;m.castShadow=m.receiveShadow=false;return m}

// ── Flames ───────────────────────────────────────────────────────────
// A gas ring is a crown of small tongues. Each one is a hollow cone: blue where
// one looks along its skin, nearly nothing where one looks through it, and a
// pale green-blue core at its foot. Below a pot they bend and run out along it.
const flameV=`attribute vec4 jet;attribute vec2 along;uniform float clock,size,gap,rad;uniform vec3 blow;varying vec4 k;varying vec3 vN,vE;
 ${noise}
 vec3 way(float t,float a,float s,float l){
  float n=airNoise(vec3(clock*5.5,s*37.,t*1.6-clock*3.))-.5,up=l*t,out1=.30*l*t*(1.-.35*t)+.0008;
  // Against the pot it turns outwards.
  float room=gap*.86,flat1=room*(1.-exp(-up/max(room,.0001)));out1+=max(0.,up-flat1)*1.25;
  vec3 p=vec3((rad+out1+n*.0016*t)*cos(a),flat1,(rad+out1+n*.0016*t)*sin(a));
  p.xz+=vec2(-sin(a),cos(a))*n*.0022*t;return p+blow*l*t*t*1.4;}
 void main(){
  float a=jet.x,s=jet.y,inner=jet.z,t=along.x,f=airNoise(vec3(clock*8.,s*91.,2.))-.5;
  float l=(.0042+.0205*size)*(1.+.34*f*(1.-.5*size))*mix(1.,.44,inner);
  vec3 p=way(t,a,s,l),q=way(t+.03,a,s,l),d=normalize(q-p+vec3(0.,1e-6,0.)),u=normalize(cross(d,vec3(-sin(a),.01,cos(a)))),v=cross(d,u);
  float w=mix(.0021,.00125,inner)*(.6+.4*size)*pow(max(0.,1.-t),.62)*(1.+1.15*sin(min(1.,t*1.9)*3.14159)*.62);
  vec3 n=u*cos(along.y)+v*sin(along.y);p+=n*w;vec4 e=modelViewMatrix*vec4(p,1.);
  vN=normalize(normalMatrix*n);vE=normalize(-e.xyz);k=vec4(t,inner,s,f);gl_Position=projectionMatrix*e;}`
const flameF=`uniform float bright,size;varying vec4 k;varying vec3 vN,vE;${eye}
 void main(){float rim=1.-abs(dot(normalize(vN),normalize(vE))),t=k.x,skin1=.16+.84*rim*rim*rim;
  vec3 c=mix(mix(vec3(.05,.20,1.),vec3(.17,.10,.72),smoothstep(.25,.95,t)),vec3(.16,.78,.92),k.y);
  float a=mix(skin1*(.75+.25*k.w)*smoothstep(0.,.10,t)*(1.-smoothstep(.55,1.,t)*.86),(.42+.58*rim)*(1.-smoothstep(.35,1.,t)),k.y);
  // A lazy flame carries a trace of yellow in its tip.
  c=mix(c,vec3(1.,.55,.16),(1.-k.y)*smoothstep(.72,1.,t)*(1.-size)*.35);
  gl_FragColor=vec4(dayShow(c*a*bright),a*.10);}`
function crown(jets,r){
 const J=[],A=[],I=[],P=[],rows=9,round=7;let n=0
 for(let j=0;j<jets;j++)for(const inner of [0,1]){const a=(j+.5)/jets*TAU,s=(j*.618)%1
  for(let i=0;i<=rows;i++)for(let q=0;q<=round;q++){J.push(a,s,inner,0);A.push(i/rows,q/round*TAU);P.push(cos(a)*r,0,sin(a)*r);if(i&&q){const b=n+i*(round+1)+q;I.push(b-round-2,b-round-1,b-1,b-1,b-round-1,b)}}
  n+=(rows+1)*(round+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('jet',new T.Float32BufferAttribute(J,4));g.setAttribute('along',new T.Float32BufferAttribute(A,2));g.setIndex(I);return g
}
export function gas(jets,r){
 const u={clock:{value:0},size:{value:0},gap:{value:1},rad:{value:r},blow:{value:V()},bright:{value:0}},m=quiet(new T.Mesh(crown(jets,r),clear({uniforms:u,vertexShader:flameV,fragmentShader:flameF,side:T.DoubleSide})),6);m.name='gas flame';return {mesh:m,u}
}
// The flame of a match: a drop with a blue foot, a dark heart round the wick and
// a yellow body.
export function wick(){
 const g=new T.PlaneGeometry(1,1,1,8).translate(0,.5,0),u={clock:{value:0},size:{value:0},blow:{value:V()},bright:{value:0}},m=quiet(new T.Mesh(g,clear({uniforms:u,side:T.DoubleSide,
  vertexShader:`uniform float clock,size;uniform vec3 blow;varying vec2 k;${noise}
   void main(){vec3 at=(modelMatrix*vec4(0.,0.,0.,1.)).xyz,to=normalize((cameraPosition-at)*vec3(1.,0.,1.)+vec3(1e-5)),side=normalize(cross(vec3(0.,1.,0.),to));float t=position.y,n=airNoise(vec3(clock*7.,t*1.7-clock*4.,3.))-.5;k=vec2(position.x*2.,t);
    vec3 p=at+side*(position.x*.017*(.7+.3*size)+n*.004*t*t)+vec3(0.,(t*.036-.0035)*size,0.)+blow*t*t*.03;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float bright,size;varying vec2 k;${eye}
   void main(){float t=k.y,w=.62*pow(max(0.,sin(3.14159*pow(clamp(t*.98+.02,0.,1.),.62))),.85)+.02,d=abs(k.x)/w,b=1.-smoothstep(.55,1.,d),core=(1.-smoothstep(.0,.62,d))*smoothstep(.06,.2,t)*(1.-smoothstep(.2,.42,t));
    vec3 c=mix(vec3(1.,.42,.08),vec3(1.,.80,.36),1.-smoothstep(.1,.85,d));c=mix(vec3(.10,.24,1.)*.7,c,smoothstep(.06,.3,t));float a=b*(1.-.55*core)*(1.-smoothstep(.72,1.,t)*.6)*step(.01,size);
    gl_FragColor=vec4(dayShow(c*a*bright),a*.32);}`})),7);m.name='match flame';return {mesh:m,u}
}

// ── Steam ────────────────────────────────────────────────────────────
// One upright sheet for each place that steams, turned to the eye. In it thin
// veils rise, fold over and come apart. It is lit by what light there is, and
// against the sun it glows.
export const WISPS=6
export function steam(){
 const g=new T.InstancedBufferGeometry(),n=WISPS,rows=9,P=[],I=[];for(let j=0;j<=rows;j++){P.push(-1,j/rows,0,1,j/rows,0);if(j){const b=j*2;I.push(b-2,b-1,b,b,b-1,b+1)}}
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.instanceCount=n
 const at=new T.InstancedBufferAttribute(new Float32Array(n*4),4),how=new T.InstancedBufferAttribute(new Float32Array(n*4),4),lean=new T.InstancedBufferAttribute(new Float32Array(n*3),3);for(const [k,a] of [['at',at],['how',how],['lean',lean]]){a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}
 const u={clock:{value:0},hue:{value:new T.Color()},sun:{value:new T.Color()},sunny:{value:V(0,1,0)}}
 const m=quiet(new T.Mesh(g,clear({uniforms:u,side:T.DoubleSide,
  // at: place and strength. how: how wide it is at its foot and how high it goes,
  // a number of its own, how brown it is.
  vertexShader:`uniform float clock;attribute vec4 at,how;attribute vec3 lean;varying vec4 k;varying vec3 w,z;
   void main(){vec3 to=normalize((cameraPosition-at.xyz)*vec3(1.,0.,1.)+vec3(1e-5)),side=normalize(cross(vec3(0.,1.,0.),to));float t=position.y,s=how.z*17.,wide=how.x*(1.+1.7*t);
    // From straight above, the sheet lies back so that it never shows its edge.
    float over=clamp(normalize(cameraPosition-at.xyz).y,0.,.92);vec3 up=normalize(vec3(0.,1.,0.)-to*over*.75);
    // It climbs as smoke does from a wick, in one long slow snake.
    float sway=t*how.y*(.17*sin(clock*1.05+s-t*4.6)+.08*sin(clock*1.7+s*2.-t*9.));
    vec3 p=at.xyz+side*(position.x*wide+sway)+up*t*how.y+lean*t*t*how.y;k=vec4(position.x,t,at.w,how.z);w=p;z=vec3(wide,how.y,how.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(at.w<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`uniform float clock;uniform vec3 hue,sun,sunny;varying vec4 k;varying vec3 w,z;${eye}${noise}
   float veil(vec3 p){float a=abs(airNoise(p)*2.-1.);return 1.-a;}
   void main(){float t=k.y,s=k.w*17.,x=k.x*z.x*46.+s,y=t*z.y*21.-clock*(2.3+.3*sin(s)),slow=clock*.33+s;
    // Two folds, a wide one and a narrow one, tear it into curls.
    vec2 fold=vec2(airNoise(vec3(x*.55,y*.5,slow))-.5,airNoise(vec3(x*.55+7.,y*.5,slow+3.))-.5);
    vec2 curl=vec2(airNoise(vec3(x*1.3+3.,y*1.1,slow*1.7))-.5,airNoise(vec3(x*1.3,y*1.1+9.,slow*1.7))-.5);
    x+=fold.x*(1.6+3.6*t)+curl.x*(.5+1.3*t);y+=fold.y*2.2+curl.y*.8;
    float soft=airNoise(vec3(x*.6,y*.45,slow+9.)),a=pow(veil(vec3(x*.62,y*.34,slow)),4.)*.95+pow(veil(vec3(x*1.35+3.,y*.6,slow*1.4+5.)),5.)*.6*(1.-.5*t);
    // Narrow at its foot, and never the same at its two sides.
    float side=k.x+fold.x*1.1*t+curl.x*.35,edge=exp(-side*side*(5.6-1.9*t))*(1.-smoothstep(.55,1.,abs(k.x)));
    float d=(a*(.27+1.0*soft)+.07*soft)*edge*smoothstep(0.,.1,t)*pow(1.-t,1.15)*k.z;d=clamp(d*.72,0.,.6);if(d<.003)discard;
    vec3 v=normalize(w-cameraPosition);float fwd=pow(max(0.,dot(v,sunny)),6.);
    vec3 c=hue*(.82+.18*soft)+sun*(.75+1.5*fwd);c=mix(c,c*vec3(.62,.5,.38),z.z);gl_FragColor=vec4(dayShow(c)*d,d);}`})),8);m.name='steam'
 return {mesh:m,u,at,how,lean,
  set(i,x,y,z,power,wide,high,seed,brown=0){at.setXYZW(i,x,y,z,power);how.setXYZW(i,wide,high,seed,brown);at.needsUpdate=how.needsUpdate=true}}
}

// ── A thread of coffee or water ──────────────────────────────────────
// It leaves the lip level, falls and grows thin, and near its end it knots.
export function thread(){
 const n=26,q=8,P=[],I=[];for(let i=0;i<=n;i++)for(let j=0;j<=q;j++){P.push(i/n,j/q*TAU,0);if(i&&j){const b=i*(q+1)+j;I.push(b-q-2,b-q-1,b-1,b-1,b-q-1,b)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I)
 const u={from:{value:V()},to:{value:V()},way:{value:V()},clock:{value:0},wide:{value:0},span:{value:new T.Vector2(0,1)},tone:{value:new T.Color()},body:{value:.9},hue:{value:new T.Color()}}
 const m=quiet(new T.Mesh(g,clear({uniforms:u,side:T.DoubleSide,
  vertexShader:`uniform vec3 from,to,way;uniform float clock,wide;uniform vec2 span;varying vec3 vN,vE;varying float t;${noise}
   vec3 fly(float s){vec3 p=mix(from,to,s);p.xz=mix(from.xz,to.xz,1.-(1.-s)*(1.-s)*.55-.45*(1.-s));p.y=mix(from.y,to.y,s*s*.82+s*.18);return p;}
   void main(){t=mix(span.x,span.y,position.x);vec3 p=fly(t),d=normalize(fly(t+.02)-p),u=normalize(cross(d,vec3(.3,.1,.9))),v=cross(d,u);
    float far=distance(from,to),w=wide*mix(1.15,.52,sqrt(t))*(1.+.55*smoothstep(.35,1.,t)*(airNoise(vec3(t*far*95.-clock*26.,3.,1.))-.5)*2.);w*=smoothstep(0.,.02,position.x)*smoothstep(0.,.03,1.-position.x)*.75+.25;
    vec3 n=u*cos(position.y)+v*sin(position.y);p+=n*w*step(.00001,wide);vec4 e=viewMatrix*vec4(p,1.);vN=mat3(viewMatrix)*n;vE=normalize(-e.xyz);gl_Position=projectionMatrix*e;if(wide<.00001)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`uniform vec3 tone,hue;uniform float body;varying vec3 vN,vE;varying float t;${eye}
   void main(){vec3 n=normalize(vN),e=normalize(vE);if(dot(n,e)<0.)discard;float f=pow(1.-dot(n,e),2.6);vec3 r=reflect(-e,n);float up=smoothstep(-.1,.8,(vec4(r,0.)*viewMatrix).y),gl=smoothstep(.93,.99,up*.5+.5*r.x+.33);
    // Where it is thin the light comes through it in its own colour, amber or clear.
    vec3 thin=pow(tone,vec3(.55));
    vec3 c=tone*hue*(.75+.45*n.y)+thin*hue*(.06+.30*f)+hue*(.004+.05*f)*up+hue*gl*.2;float a=clamp(body+f*.35+gl*.3,0.,1.);gl_FragColor=vec4(dayShow(c)*a,a);}`})),7);m.name='thread';return {mesh:m,u}
}

// ── Drops, crumbs, sparks ────────────────────────────────────────────
export function specks(count=96){
 const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*3).fill(-99),3),hue=new T.BufferAttribute(new Float32Array(count*4),4),far=new Float32Array(count*3),life=new Float32Array(count),floor=new Float32Array(count).fill(-99),kind=new Uint8Array(count);pos.setUsage(T.DynamicDrawUsage);hue.setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',pos);g.setAttribute('hue',hue);const u={high:{value:700},air:{value:new T.Color()}}
 const m=quiet(new T.Points(g,clear({uniforms:u,
  vertexShader:`attribute vec4 hue;uniform float high;uniform vec3 air;varying vec4 k;void main(){vec4 e=viewMatrix*vec4(position,1.);float s=abs(hue.w);k=vec4(hue.w<0.?hue.rgb:hue.rgb*air,1.);gl_PointSize=min(24.,s*high*projectionMatrix[1][1]/max(.05,-e.z));gl_Position=s>0.?projectionMatrix*e:vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying vec4 k;${eye}void main(){float d=length(gl_PointCoord-.5)*2.,a=1.-smoothstep(.62,1.,d);if(a<.02)discard;gl_FragColor=vec4(dayShow(k.rgb*(1.-.5*d*(gl_PointCoord.y)))*a,a);}`})),7);m.name='specks'
 let next=0,busy=0
 return {mesh:m,u,get busy(){return busy},
  // kind 0 falls and lies for a moment, 1 is a spark that burns out.
  throw(x,y,z,vx,vy,vz,r,g1,b,size,time,low=-99,k=0){const i=next;next=(next+1)%count;pos.setXYZ(i,x,y,z);far[i*3]=vx;far[i*3+1]=vy;far[i*3+2]=vz;hue.setXYZW(i,r,g1,b,k?-size:size);life[i]=time;floor[i]=low;kind[i]=k;busy=max(busy,time)},
  tick(dt){if(busy<=0)return;busy-=dt
   for(let i=0;i<count;i++){if(life[i]<=0)continue;life[i]-=dt;const j=i*3;if(life[i]<=0){hue.array[i*4+3]=0;continue}
    if(kind[i]===1){hue.array[i*4+3]*=exp(-dt*5);far[j]*=exp(-dt*5);far[j+2]*=exp(-dt*5)}
    if(pos.array[j+1]<=floor[i]){far[j]=far[j+1]=far[j+2]=0;continue}
    far[j+1]-=(kind[i]===1?3:9.8)*dt;pos.array[j]+=far[j]*dt;pos.array[j+1]=max(floor[i],pos.array[j+1]+far[j+1]*dt);pos.array[j+2]+=far[j+2]*dt}
   pos.needsUpdate=hue.needsUpdate=true}}
}

// ── What stands in a vessel ──────────────────────────────────────────
// A face that stays level while its vessel leans, and meets the wall all round.
// inner(y) is how wide the vessel is at a height. The edge carries the foam.
const AROUND=48,STEPS=[0,.34,.62,.82,.925,.978,1]
const arcX=new Float64Array(AROUND+1),arcZ=arcX.slice()
for(let i=0;i<=AROUND;i++){const b=i/AROUND*TAU;arcX[i]=cos(b);arcZ[i]=sin(b)}
// The shoulder of the moka narrows in two steps. A direct sample avoids
// boxing a height for the variable wall callback at each bisection.
export const potWall=y=>y<.0635?lerp(.0415,.0338,clamp((y-.008)/.05,0,1)):.0258
export function face(inner,{floor,brim,stuff=[0x1b0c05,.085],foam=0x9a6a3c}){
 const n=STEPS.length*(AROUND+1),g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(n*3),3),nor=new T.BufferAttribute(new Float32Array(n*3),3),col=new T.BufferAttribute(new Float32Array(n*3),3),fin=new Float32Array(n*4),I=[],dark=new T.Color(stuff[0]),pale=new T.Color(foam)
 for(let i=0;i<n;i++)fin[i*4+1]=stuff[1]
 for(let j=1;j<STEPS.length;j++)for(let i=0;i<AROUND;i++){const a=j*(AROUND+1)+i,b=a-AROUND-1;I.push(b,b+1,a,b+1,a+1,a)}
 for(const a of [pos,nor,col])a.setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',pos);g.setAttribute('normal',nor);g.setAttribute('color',col);g.setAttribute('finish',new T.BufferAttribute(fin,4));g.setAttribute('grain',pos);g.setIndex(I);g.boundingSphere=new T.Sphere(V(0,(floor+brim)/2,0),.09)
 const m=new T.Mesh(g,skin());m.userData.trim=true;m.userData.solid=false;m.renderOrder=1;m.receiveShadow=true
 let was=NaN,wx=NaN,wz=NaN,wf=NaN
 // Every water level in a stationary pot shares its projected spokes.
 const spoke=new Float64Array((AROUND+3)*3)
 const water=inner===potWall
 let hasClearSkin=false
 let tiltX=NaN,tiltZ=NaN
 function tilt(nx,nz,ny){
  tiltX=nx;tiltZ=nz
  const tip=hypot(nx,nz),dx=tip>.001?nx/tip:1,dz=tip>.001?nz/tip:0
  spoke[0]=dx;spoke[1]=dz;spoke[3]=-dx;spoke[4]=-dz
  for(let i=0;i<=AROUND;i++){
   const ux=dx*arcX[i]*ny-dz*arcZ[i],uz=dz*arcX[i]*ny+dx*arcZ[i],l=hypot(ux,uz)
   const start=6+3*i,x=ux/l,z=uz/l,a=Math.atan2(z,x)
   spoke[start]=x;spoke[start+1]=z
   spoke[start+2]=.5+.3*sin(a*2+1.3)+.2*sin(a*5+.4)
  }
 }
 // An upright jug has one radius. Only a spoke on a rounding boundary
 // needs its own search. Keep all fourteen steps even as the water boils.
 function circle(high){
  const wall=inner(min(high,brim))
  let r=0,hi=.09
  for(let t=0;t<14;t++){
   const span=(r+hi)/2
   if(abs(span-wall)<1e-13)return -1
   if(span<wall)r=span
   else hi=span
  }
  return r
 }
 const spans=new Float64Array(AROUND+3)
 // Solve all spokes together. This loop only sees doubles and the wall
 // profile, regardless of the particular mesh or the foam in the vessel.
 function edgeOfPool(high,kx,kz){
  const flat=kx===0&&kz===0?circle(high):-1
  if(flat>=0){spans[0]=spans[1]=0;spans.fill(flat,2);return}
  let cx=0,cz=0,far=0
  for(let i=-2;i<=AROUND;i++){
   const start=6+i*3,x=spoke[start],z=spoke[start+1]
   // Same fourteen bisections on every spoke, including the centre pair.
   let r=0,hi=.09
   for(let t=0;t<14;t++){
    const span=(r+hi)/2,px=cx+x*span,pz=cz+z*span,y=high+kx*px+kz*pz
    if(y<floor){hi=span;continue}
    const h=min(y,brim),wall=water?potWall(h):inner(h),rr=px*px+pz*pz,edge=wall*wall
    if(abs(rr-edge)<1e-16?hypot(px,pz)<wall:rr<edge)r=span
    else hi=span
   }
   if(i===-2)far=r
   else if(i===-1){const mid=(far-r)/2;spans[0]=cx=spoke[0]*mid;spans[1]=cz=spoke[1]*mid}
   else spans[i+2]=r
  }
 }
 // high is where it stands at rest, nx and nz how the vessel leans, seen from it.
 return {mesh:m,dark,pale,set(high,nx,nz,froth=0){
  m.visible=high>floor+.0004;if(!m.visible){was=NaN;return}
  if(abs(high-was)<.00004&&abs(nx-wx)<.0012&&abs(nz-wz)<.0012&&abs(froth-wf)<.01)return
  was=high;wx=nx;wz=nz;wf=froth;const ny=sqrt(max(.05,1-nx*nx-nz*nz))
  // How far the pool goes from a point of it that way, up to the wall or to where
  // it runs out on the bare floor. The fan is spread from its middle, or a
  // leaning cup would show its corners.
  const kx=-nx/ny,kz=-nz/ny
  const turn=nx!==tiltX||nz!==tiltZ
  if(turn)tilt(nx,nz,ny)
  const plain=water&&froth===0
  const coat=!plain||!hasClearSkin
  hasClearSkin=plain
  edgeOfPool(high,kx,kz)
  const cx=spans[0],cz=spans[1],h0=high+kx*cx+kz*cz
  for(let i=0;i<=AROUND;i++){
   const start=6+i*3,x=spoke[start],z=spoke[start+1],r=spans[i+2]
   const y=high+kx*(cx+x*r)+kz*(cz+z*r),dry=y<floor+.0008,patch=spoke[start+2]
   for(let j=0;j<STEPS.length;j++){
    const o=(j*(AROUND+1)+i),s=STEPS[j],q=j===STEPS.length-1;pos.array[o*3]=cx+x*r*s;pos.array[o*3+1]=h0+(y-h0)*s+(q&&!dry?.00055:0);pos.array[o*3+2]=cz+z*r*s
    if(turn){nor.array[o*3]=nx-(q?x*.55:0);nor.array[o*3+1]=ny;nor.array[o*3+2]=nz-(q?z*.55:0)}
    if(!coat)continue
    // Foam is a thin seam at the wall, here and there a little wider. It stays
    // as smooth as the coffee, or it would mirror like glaze and look grey.
    const f=froth*(dry?.25:1)*(s>.99?.8+.2*patch:s>.95?.42+.34*patch:s>.9?.16+.3*patch:s>.8?.05+.12*patch:.03)
    col.array[o*3]=dark.r+(pale.r-dark.r)*f;col.array[o*3+1]=dark.g+(pale.g-dark.g)*f;col.array[o*3+2]=dark.b+(pale.b-dark.b)*f;fin[o*4+1]=stuff[1]+.045*f}
  }
  pos.needsUpdate=true
  if(turn)nor.needsUpdate=true
  if(coat)col.needsUpdate=g.attributes.finish.needsUpdate=true}}
}
// A tint that lies on something: water behind white plastic, the brown line a
// cup keeps, a stain. Colour and strength stand at each corner.
let film=null
export const tint=()=>film??=new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.3,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
export function band(n,rows,inward=false,many=1){
 const g=new T.BufferGeometry(),c=(n+1)*rows*many,I=[];for(const [k,s] of [['position',3],['normal',3],['color',4]]){const a=new T.BufferAttribute(new Float32Array(c*s),s);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}
 for(let m=0;m<many;m++)for(let j=1;j<rows;j++)for(let i=0;i<n;i++){const a=(m*rows+j)*(n+1)+i,b=a-n-1;if(inward)I.push(b,b+1,a,b+1,a+1,a);else I.push(b,a,b+1,b+1,a,a+1)}
 g.setIndex(I);g.boundingSphere=new T.Sphere(V(0,.09,0),.2);const m=quiet(new T.Mesh(g,tint()),2);m.frustumCulled=true;return m
}
export const freeFilm=()=>{film?.dispose();film=null}
