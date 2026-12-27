import * as T from 'three'
import {stock,shade,shift} from './joinsStock.js'
const {abs,sin,cos,PI,max,min}=Math
const N=72
export const front=52
export function frame(plan,i){
 const c=i?plan.faggio:plan.sole,n=c.niche,a=n.at,y=n.y,b=c.rooms[n.room].box
 return {p:i?[b[2]-front/1000,y,a]:[a,y,b[1]+front/1000],yaw:i?-PI/2:0,id:(i?'F.':'S.')+n.room,base:c.floors[1]}
}
function plate(s,j,w){
 const {slab,seam,fan,wire,rod,tri,quad,dice}=s
 const chip=0x7a7469,edge=0x756e61,mid=0x777164,dark=0x362e27,deep=0x201912,plaster=0xa49b85
 const ring=(r,z)=>Array.from({length:N},(_,i)=>{
  const a=2*PI*i/N,t=r+.28*sin(a*9)+.11*cos(a*13)
  return [t*cos(a),260+t*sin(a),-46-z]
 })
 const square=ring(1,0).map((_,i)=>{
  const a=2*PI*i/N,d=68/max(abs(cos(a)),abs(sin(a)))
  return [d*cos(a),260+d*sin(a),-45.45-.25*cos(7*a)]
 })
 const a=ring(46.6,-.7),b=ring(44,-1.5),c=ring(43.75,-3)
 seam(square,a,edge,0,true,.15);seam(a,b,0x8f8572);seam(b,c,dark)
 const e=ring(42.3,-3.1)
 seam(c,e,deep,5)
 for(const [x0,x1,y0,y1] of [[-126,-68,192,328],[68,434,192,328],[-126,434,134,192],[-126,0,328,382],[0,434,328,382]]){
  const l=x1-x0,h=y1-y0
  slab(x0+l/2,y0+h/2,-14,l-.95,h-1,59.7,shade(mid,.94+dice()*.09),0,1.1)
 }
 for(const [v,h] of [[382,54],[436,65],[70,64],[5,65]]){
  let x=-126
  for(let k=0;k<3;k++){
   const w=k===2?434-x:134+53*dice()
   slab(x+w/2,v+h/2,-7+dice()*3,w-3,h-3,61+3*dice(),shade(chip,.75+.35*dice()),0,2+dice()*2,.008*dice())
   x+=w
  }
 }
 for(const x of [-126,434]){
  slab(x,253,-5,4,490,44,dark,0,.45)
  for(let j=0;j<7;j++)slab(x+.8,36+j*71,-22,2.3,64,19,edge,0,.44)
 }
 for(let i=0;i<24;i++){
  const x=77+340*dice(),h=223+88*dice(),r=dice()**3*5+.45
  tri([x,h,-44],[x+r,h+.6*r,-44.1],[x+2*r,h+r*.1,-44.15],shade(chip,.45+.64*dice()),0)
 }
 // End of the bed joint. Fresh lime is a different width from the old.
 const state=j?w.choice:w.seal
 if(!w.stock[0]){
  wire([[-18,212,-47],[-9,212,-51],[8,213,-52],[12,216,-51],[10,217,-50]],.9,0xb79565,1,5)
  tri([-12,212,-51],[5,213,-53],[11,219,-48],0x9e7a52,1)
 }
 if(!w.stock[1]){
  tri([412,97,-40],[430,99,-44],[436,159,-43],0x887d6f)
  tri([427,97,-44],[437,119,-45],[431,151,-44],0xa09986)
  tri([427,97,-44],[419,127,-41],[433,130,-44],0x685f50)
 }
 if(!w.stock[2]&&w.mark[4]){
  wire([[133,190,-46],[146,188,-48],[157,183,-51],[163,184,-52],[162,189,-49]],1.16,0x823529,3,6)
  wire([[146,188,-48],[152,183,-51],[160,184,-53]],.46,0xa85a43,3,4)
 }
 slab(144,191.7,-42,126,6.8,6,dark,7,.65)
 if(state){
  const length=[0,121,117,127][state]||90
  slab(82+length/2,192,-45.3,length,6.6,state===1?5:8,state===2?0x80715e:plaster,0,.84)
  for(let k=0;k<12;k++){
   const x=87+dice()*109
   tri([x,195,-48.2],[x+3,194,-49.4],[x+22*dice(),194+6*dice(),-45],plaster)
  }
 }else{
  slab(107,188,-46,34,4,14,plaster,0,1)
  slab(126,187,-48,12,3,10,0x897e70,0,.45,-.075)
 }
 for(const x of [-33,31]){
  const h=260+Math.sqrt(44*44-x*x)
  rod([x,h,-46],[x+4,h+5,-46],.55,deep,7,4,.1)
 }
 wire([[0,304,-45.9],[.24,311,-46],[0,322,-46],[0,328,-46]],.67,dark,7,5)
 slab(.68,316,-46,1.35,24,1.25,0x988e77,0,.2)
 slab(1,214,-47,24,3.8,6,0x756149,1,.5)
 if(j&&state===1)slab(2,210,-51,71,5,14,0x71523c,1,1)
 if(!j&&w.stool)wire([[191,190,-47],[192,178,-47],[197,174,-47]],.63,0x803429,3)
 // Hairline splits at the lower joints.
 for(let i=0;i<2;i++){
  const x=i?105:-91
  quad([x,196,-44.2],[x+.5,197,-44.2],[x+4,209,-44.3],[x+2,210,-44.4],edge)
 }
}
function round(s,j,w){
 const {seam,fan,wire,tri,slab,dice}=s
 s.part=1
 function ring(r,z){
  return Array.from({length:N},(_,i)=>{
   const a=2*PI*i/N,t=r+.18*cos(a*5)+.09*sin(a*7)
   return [t*cos(a),260+max(-41.45,t*sin(a)),-46-z]
  })
 }
 const b=ring(41.6,-68),m=ring(42.9,-65),f=ring(42.95,-1.5),p=ring(42.1,0)
 fan([0,260,22],b,0x634835,2)
 seam(b,m,0x6d4e36,1);seam(m,f,0x856344,1);seam(f,p,0x967451,2)
 fan([0,260,-46],p,0x815f41,2)
 wire([[0,302.5,-46.3],[1.2,293,-46.3],[-.55,287,-46.2],[1,276,-46.15],[-2,265,-46.04]], [1.18,.97,.64,.48,.13],0x2f2118,7,5)
 wire([[.5,302.2,-46.6],[.45,302.6,-32],[.3,303,-22],[.8,303,-11],[.4,302,16]],1.1,0x9f7753,1)
 slab(0,218.8,-44.5,21,1.15,3.5,0xad8c69,1,.2)
 for(let i=0;i<17;i++){
  const a=i*2.3,r=39+2*dice(),t=1.5+9*dice()**3
  tri([r*cos(a),260+r*sin(a),-46.2],[r*cos(a+.012),260+r*sin(a+.012),-46.15],
   [(r-t)*cos(a-.04),260+(r-t)*sin(a-.04),-46.14],0x523922,7)
 }
 if(w.good[j]>=5)for(let i=0;i<14;i++){
  const a=-.4+dice()*2.9,r=36+5*dice()
  tri([r*cos(a),260+r*sin(a),-46.18],[r*cos(a+.02),260+r*sin(a+.02),-46.18],
   [r*cos(a+.05),260+r*sin(a+.05),-46.24],0xa9875b,9)
 }
 s.part=0
}
export function makeBoard(w,i){
 const s=stock(110+i)
 plate(s,i,w);round(s,i,w)
 return s.end()
}
export const noise=`
float j0(vec3 p){
 vec3 a=fract(p*.1031); a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float j1(vec3 p){
 vec3 i=floor(p),v=fract(p);v=v*v*(3.-2.*v);
 return mix(mix(mix(j0(i),j0(i+vec3(1,0,0)),v.x),mix(j0(i+vec3(0,1,0)),j0(i+vec3(1,1,0)),v.x),v.y),
 mix(mix(j0(i+vec3(0,0,1)),j0(i+vec3(1,0,1)),v.x),mix(j0(i+vec3(0,1,1)),j0(i+vec3(1)),v.x),v.y),v.z);
}
float j2(float x,float w){
 float d=min(1.,fwidth(x)*.31);
 return (1.-smoothstep(w,w+.19,abs(sin(x))))*(1.-d);
}
`
const same='varying vec3 jP; varying float jG; uniform vec4 jK;'
export function boardMat(game){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide})
 const u={jK:{value:new T.Vector4()},jM:{value:new T.Matrix4()}}
 const o={name:'joins.s',uniforms:u,before:same+'attribute float grain; uniform mat4 jM;',
  lean:'if(grain>15.5)objectNormal=mat3(jM)*objectNormal;',
  shape:'jG=mod(grain,16.);jP=position;if(grain>15.5)transformed=(jM*vec4(transformed,1.)).xyz;',
  place:'if(jK.w>0.5&&gl_Position.w>0.)gl_Position.z=max(gl_Position.z,-.9998*gl_Position.w);',
  head:same+noise,
  color:`
   vec3 jp=jP;float jk=floor(jG+.5);
   float a0=j1(jp*.035),a1=j1(jp*.23),a2=j1(jp*.71);
   float cutK=1.-.22*(a0-.4)-.3*(a1-.4)-.15*a2;
   if(jk<.5){
    cutK+=.18*j2(jp.y*.62+jp.x*.13+4.*a1,.08)+.15*smoothstep(.62,.76,a2);
    float m=length((jp.xy-vec2(275.,-103.))*vec2(.92,1.16))-32.*a0-14.*a1;
    float wet=(1.-smoothstep(66.,80.,m))*jK.y;
    diffuseColor.rgb*=mix(vec3(1),vec3(.49,.46,.42),wet);
    cutK+=.22*smoothstep(61.,71.,m)*(1.-smoothstep(71.,80.,m))*jK.y;
   }else if(jk<2.5){
    vec2 b=jp.xy+vec2(6.,-4.);
    float t=jk>1.5?length(b*vec2(.94,1.03)):atan(b.y,b.x)*29.;
    float q=length(jp.xy);
    cutK-=.29*j2(1.53*t+.18*sin(t*1.4)+1.3*a0+.48*a1,.29);
    cutK-=.13*j2(jp.y*2.1+jp.x*.07+.43*a1,.24);
    cutK*=mix(1.,.58,smoothstep(20.,37.,jp.y+3.*a0));
    cutK+=.16*jK.z*smoothstep(30.,40.,q);
   }else if(jk==7.)cutK=.5;
   diffuseColor.rgb*=cutK;`,
  rough:'roughnessFactor-=jK.z*.24*step(1.,jG)*step(jG,2.);',
  glow:'if(abs(jG-5.)<.2)totalEmissiveRadiance+=vec3(.65,.21,.049)*jK.x;'}
 game.dress?.(m,o)
 return {m,u,hooks:o}
}
