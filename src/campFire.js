import * as T from 'three'
import {ware,skin} from './ware.js'

// What burns inside the camp range: a bed of coals, charred splits and three
// sheets of flame that answer to the draught.
const V=(...a)=>new T.Vector3(...a)
export function firebox(){
 const power={value:.6},clock={value:0},fresh={value:0}
 const k=ware(61)
 // Coals heaped toward the back, under two splits burnt through the middle.
 for(let i=0;i<64;i++){
  const a=k.rnd(-1,1),b=k.rnd(-1,1),g=new T.IcosahedronGeometry(k.rnd(.011,.024),0)
  k.put('char',g,{at:[2.72+a*.225,.426+.026*(1-a*a)*(1-.4*b)+k.rnd(0,.008),3.115+b*.135],rot:[k.rnd(0,3),k.rnd(0,3),0]})
 }
 const billet=(a,b,r)=>k.tube('char',[a,a.map((q,i)=>(q+b[i])/2+(i===1?.004:0)),b],t=>r*(1-.24*Math.sin(Math.PI*t)),{n:9,steps:9})
 billet([2.53,.452,3.19],[2.90,.468,3.10],.03);billet([2.56,.47,3.05],[2.93,.45,3.17],.027);billet([2.60,.505,3.17],[2.87,.496,3.05],.022)
 // A few under the open ring in the hob.
 for(let i=0;i<16;i++)k.put('char',new T.IcosahedronGeometry(k.rnd(.012,.02),0),{at:[3.06+k.rnd(-.055,.055),.79,3.235+k.rnd(-.055,.055)],rot:[k.rnd(0,3),0,k.rnd(0,3)]})
 const embers=k.geometry(),coal=skin(embers),hot=coal.clone();hot.onBeforeCompile=(base=>(sh,r)=>{
  base(sh,r);Object.assign(sh.uniforms,{power,clock})
  sh.fragmentShader='uniform float power,clock;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float seam=wareNoise(vWare*46.+vec3(0.,clock*.06,0.)),breath=.72+.28*wareNoise(vWare*7.+clock*.5);
   float P=min(power,.78),live=smoothstep(.9-.62*P,1.15-.3*P,seam*breath+.28)*step(.01,power);
   totalEmissiveRadiance+=mix(vec3(.9,.09,.012),vec3(2.2,.72,.12),live*seam*seam*1.3)*live*(.6+1.25*power);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.31,.29),(1.-live)*smoothstep(.45,.75,wareNoise(vWare*90.))*.6);`)
 })(coal.onBeforeCompile);hot.customProgramCacheKey=()=>'embers-2'
 const coals=new T.Mesh(embers,hot);coals.name='Coals';coals.receiveShadow=true;coals.userData.soft=true
 const g=new T.BufferGeometry(),pos=[],uv=[],idx=[]
 for(const [i,[x,z,w,h]] of [[2.68,3.03,.36,.25],[2.77,3.10,.38,.22],[2.71,3.165,.33,.18]].entries()){pos.push(x-w/2,.425,z,x+w/2,.425,z,x+w/2,.425+h,z,x-w/2,.425+h,z);uv.push(i*3,0,i*3+1,0,i*3+1,1,i*3,1);const b=4*i;idx.push(b,b+1,b+2,b,b+2,b+3)}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
 const flames=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{power,clock,fresh},
  vertexShader:'varying vec2 st;varying float s;void main(){s=floor(uv.x/3.);st=vec2(uv.x-3.*s,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float power,clock,fresh;varying vec2 st;varying float s;
   float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
   void main(){float t=clock*(1.5+.5*s)+s*9.;vec2 p=vec2(st.x*4.+s*3.,st.y*2.3-t);
    float sway=(n(p*.8+3.)-.5)*.5*st.y;float turb=n(p+vec2(sway,0.))*.62+n(p*2.3)*.3+n(p*5.)*.1;
    float tall=mix(.2,1.05,power)+.25*fresh,side=1.-pow(abs(st.x-.5)*2.,2.6);
    float f=smoothstep(.0,.36,turb*side-st.y/tall*.72+.06);
    f*=smoothstep(0.,.06,st.y)*.8+.2;vec3 c=mix(vec3(1.4,.2,.02),vec3(2.6,1.35,.34),smoothstep(.25,.95,f));
    gl_FragColor=vec4(c*f*(.6+1.1*power)*step(.02,power),1.);}`}))
 flames.name='glow of the range fire';flames.renderOrder=6;flames.userData.soft=true
 return {coals,flames,set(p,t,f){power.value=p;clock.value=t;fresh.value=f;flames.visible=p>.05}}
}

// The iron shell itself, cast in one with a mouth, an ash slot and one ring.
export function rangeShell(){
 const k=ware(62),X=2.74,Z=3
 const hole=(x0,y0,x1,y1,r=.012)=>{const h=new T.Path();h.moveTo(x0+r,y0);h.lineTo(x1-r,y0);h.quadraticCurveTo(x1,y0,x1,y0+r);h.lineTo(x1,y1-r);h.quadraticCurveTo(x1,y1,x1-r,y1);h.lineTo(x0+r,y1);h.quadraticCurveTo(x0,y1,x0,y1-r);h.lineTo(x0,y0+r);h.quadraticCurveTo(x0,y0,x0+r,y0);return h}
 const front=new T.Shape();front.moveTo(2.225,.255);front.lineTo(3.255,.255);front.lineTo(3.255,.84);front.lineTo(2.225,.84)
 front.holes.push(hole(2.44,.415,3,.705,.03),hole(2.515,.288,2.925,.362))
 const soot=(p,n)=>p.y>.68&&p.x>2.4&&p.x<3.05&&n.z>.5?.62:1
 k.put('iron',new T.ExtrudeGeometry(front,{depth:.014,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1,curveSegments:5}).translate(0,0,3.329),{shade:soot})
 for(const s of [-1,1])k.box('iron',[.018,.585,.672],{at:[X+s*.506,.5475,2.992],r:.003})
 k.box('iron',[1.0,.585,.018],{at:[X,.5475,2.662],r:.003});k.box('iron',[1.0,.018,.66],{at:[X,.264,3],r:.003})
 // Rubbed corner columns, a plinth and a moulded lip under the plate.
 for(const s of [-1,1])for(const f of [-1,1]){
  const x=X+s*.509,z=Z+f*.341
  k.rod('iron',[x,.285,z],[x,.815,z],.0155,.0155,{wear:.35});for(const h of [.29,.55,.81])k.ball('iron',.021,{at:[x,h,z],flatten:.5,wear:.7})
  // Bowed legs that end in a flat paw.
  k.tube('iron',[[x-s*.05,.27,z-f*.04],[x-s*.008,.205,z-f*.004],[x-s*.012,.12,z-f*.012],[x+s*.008,.045,z+f*.008],[x+s*.02,.018,z+f*.018]],t=>.036-.017*Math.sin(Math.PI*Math.min(1,t*1.15)),{n:12,steps:16,wear:t=>.25+.3*t})
  k.ball('iron',.031,{at:[x+s*.022,.014,z+f*.02],flatten:.45,wear:.5})
 }
 k.box('iron',[1.075,.026,.728],{at:[X,.268,Z],r:.008});k.box('iron',[1.085,.022,.735],{at:[X,.832,Z],r:.009})
 for(let i=0;i<13;i++)k.ball('iron',.0062,{at:[2.27+i*.0785,.79,3.348],scale:[1,1,.6],wear:.8})
 // Raised panel and rosette on each flank, a fielded strip by the door.
 for(const s of [-1,1]){
  const x=X+s*.517,fr=[[.31,2.74],[.31,3.26],[.76,3.26],[.76,2.74]]
  for(let i=0;i<4;i++){const [a,b]=fr[i],[c,d]=fr[(i+1)%4];k.rod('iron',[x,a,b],[x,c,d],.0075,.0075,{wear:.5})}
  for(let i=0;i<8;i++){const a=i*Math.PI/4;k.ball('iron',.026,{at:[x-s*.002,.535+.042*Math.sin(a),Z+.042*Math.cos(a)],scale:[.28,1,.55],rot:[-a,0,0],wear:.6})}
  k.ball('iron',.017,{at:[x,.535,Z],scale:[.6,1,1],wear:.9})
 }
 // Fire bricks, blackened toward the crown.
 const brick=(w,h,at,rot,nx,ny)=>{const g=new T.PlaneGeometry(w,h,nx,ny),d=.003;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)k.box('brick',[w/nx-d,h/ny-d,.012],{plain:true,r:.003,...pose(at,rot,[(i+.5)/nx*w-w/2+(j%2?.0:.0),(j+.5)/ny*h-h/2,0]),shade:p=>1})
  g.dispose()}
 const pose=(at,rot,[x,y,z])=>{const q=new T.Quaternion().setFromEuler(new T.Euler(...rot)),p=V(x,y,z).applyQuaternion(q).add(V(...at));return {at:p.toArray(),q}}
 brick(.6,.32,[2.72,.56,2.93],[0,0,0],4,4);brick(.4,.32,[2.425,.56,3.12],[0,Math.PI/2,0],3,4);brick(.4,.32,[3.015,.56,3.12],[0,-Math.PI/2,0],3,4)
 k.box('soot',[.62,.012,.42],{at:[2.72,.724,3.12]});k.box('soot',[.6,.012,.42],{at:[2.72,.392,3.12]})
 for(let i=0;i<11;i++)k.rod('iron',[2.45+i*.054,.412,2.94],[2.45+i*.054,.412,3.33],.008,.008)
 k.box('iron',[.56,.03,.012],{at:[2.72,.425,3.318],r:.004,wear:.5})
 // The shaft below the loose ring, black with old smoke.
 k.turn('soot',[[.078,.872],[.078,.775],[0,.775]],{at:[3.06,0,3.235],n:28})
 // The hob: one casting with rubbed rims, two rings and an open hole.
 const top=new T.Shape(),x0=2.186,x1=3.294,z0=-3.372,z1=-2.628,c=.022
 top.moveTo(x0+c,z0);top.lineTo(x1-c,z0);top.quadraticCurveTo(x1,z0,x1,z0+c);top.lineTo(x1,z1-c);top.quadraticCurveTo(x1,z1,x1-c,z1);top.lineTo(x0+c,z1);top.quadraticCurveTo(x0,z1,x0,z1-c);top.lineTo(x0,z0+c);top.quadraticCurveTo(x0,z0,x0+c,z0)
 const ring=new T.Path();ring.absarc(3.06,-3.235,.0875,0,Math.PI*2,true);top.holes.push(ring)
 const near=(p,x,z,r,w)=>Math.exp(-(((Math.hypot(p.x-x,p.z-z)-r)/w)**2))
 const plate=new T.ExtrudeGeometry(top,{depth:.034,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:3,curveSegments:26}).rotateX(-Math.PI/2).translate(0,.852,0)
 k.put('black',plate,{along:'x',wear:p=>p.y>.884&&(p.x<x0+.03||p.x>x1-.03||p.z>3.35)?.55:.1})
 // Seats and grooves are laid on as thin rubbed bands.
 const band=(x,z,r,w,wear,y=.8922)=>k.turn('iron',[[r+w,y-.0012,.2],[r+w*.7,y,wear],[r-w*.7,y,wear],[r-w,y-.0012,.2]],{at:[x,0,z],n:56})
 band(3.022,2.915,.172,.007,.75);band(3.022,2.915,.119,.0035,.45);band(3.022,2.915,.062,.003,.3);band(2.649,3.092,.151,.006,.7);band(2.649,3.092,.098,.003,.35);band(3.06,3.235,.0945,.0055,.95)
 k.turn('iron',[[.0875,.8775,.4],[.0735,.8765,.3],[.0735,.868]],{at:[3.06,0,3.235],n:40})
 return k.mesh('Range iron')
}

// A door with seven slots to see the fire through, and a cool beech knob.
export function rangeDoor(){
 const k=ware(63),x0=2.412,x1=3.03,y0=.394,y1=.726,r=.03
 const o=new T.Shape();o.moveTo(x0+r,y0);o.lineTo(x1-r,y0);o.quadraticCurveTo(x1,y0,x1,y0+r);o.lineTo(x1,y1-r);o.quadraticCurveTo(x1,y1,x1-r,y1);o.lineTo(x0+r,y1);o.quadraticCurveTo(x0,y1,x0,y1-r);o.lineTo(x0,y0+r);o.quadraticCurveTo(x0,y0,x0+r,y0)
 for(let i=0;i<8;i++){
  const x=2.5+i*.0585,w=.0165,h=.071+.026*Math.sin(Math.PI*(i+.5)/8),p=new T.Path()
  p.moveTo(x-w,.553-h);p.lineTo(x-w,.553+h);p.absarc(x,.553+h,w,Math.PI,0,true);p.lineTo(x+w,.553-h);p.absarc(x,.553-h,w,0,-Math.PI,true);o.holes.push(p)
 }
 k.put('iron',new T.ExtrudeGeometry(o,{depth:.014,bevelEnabled:true,bevelSize:.0035,bevelThickness:.0035,bevelSegments:2,curveSegments:7}).translate(0,0,3.3545),{wear:p=>p.z>3.371?.28:0,shade:p=>p.z<3.352?.4:1})
 // Brass bead round the field, kept bright by sleeves.
 const bead=[],q=(cx,cy,a0)=>{for(let i=0;i<4;i++){const a=a0+i*Math.PI/6;bead.push([cx+.022*Math.cos(a),cy+.022*Math.sin(a),3.3735])}}
 q(2.985,.681,0);q(2.457,.681,Math.PI/2);q(2.457,.439,Math.PI);q(2.985,.439,Math.PI*1.5)
 k.tube('brass',bead,.0048,{closed:true,steps:72,n:8,wear:.6})
 for(const [x,y] of [[2.44,.7],[3.003,.7],[2.44,.42],[3.003,.42]])k.ball('iron',.0068,{at:[x,y,3.3735],scale:[1,1,.55],wear:.8})
 for(const y of [.462,.662]){k.rod('iron',[2.394,y-.036,3.372],[2.394,y+.036,3.372],.0125,.0125,{wear:.5});k.ball('brass',.0098,{at:[2.394,y+.041,3.372],wear:.6});k.box('iron',[.075,.034,.007],{at:[2.432,y,3.3755],r:.002,wear:.4})}
 // Stem, cooling coil and a turned knob on the latch side.
 k.rod('iron',[2.998,.56,3.37],[2.998,.56,3.408],.0065);k.rod('brass',[2.998,.56,3.371],[2.998,.56,3.376],.017,.015,{wear:.6})
 const coil=[];for(let i=0;i<=40;i++){const a=i*.62;coil.push([2.998+.0098*Math.cos(a),.56+.0098*Math.sin(a),3.377+i*.00078])}
 k.tube('steel',coil,.0017,{n:6,steps:110,wear:.4})
 k.turn('beech',[[.006,0],[.0135,.003,.6],[.0205,.014,.9],[.0215,.024,1],[.0165,.036,.8],[0,.0405,.7]],{at:[2.998,.56,3.408],rot:[Math.PI/2,0,0],n:22,shade:p=>.86})
 k.box('iron',[.034,.018,.02],{at:[3.036,.56,3.348],r:.004,wear:.7})
 return k.mesh('Range door iron')
}
