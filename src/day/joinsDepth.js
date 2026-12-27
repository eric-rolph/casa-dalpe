import * as T from 'three'
import {noise} from './joinsLarch.js'

const vary=`
 varying vec3 vJ;
 varying vec3 vC;
 varying float vT;
 varying float vD;
 uniform vec3 jEye;
 uniform vec4 jA;
 uniform vec4 jB;
`
const vertexShader=vary+`
 attribute float grain;
 uniform mat4 jPose[10];
 void main(){
  int k=int(floor(grain/16.));
  vec4 p=vec4(position,1.);
  if(k>0)p=jPose[k-1]*p;
  vJ=p.xyz;vC=color;vT=mod(grain,16.);
  vec4 q=modelViewMatrix*p;
  vD=-q.z;
  gl_Position=projectionMatrix*q;gl_Position.z=0.;
 }
`
const fragmentShader=vary+noise+`
 uniform vec2 jClip;
 float sq(vec3 p){return dot(p,p);}
 float ray(vec3 r,vec3 n,float s){return (.27+.73*max(0.,dot(normalize(r),n)))/(1.+s*sq(r));}
 void main(){
  float k=jEye.z/(jEye.z-vJ.z);
  vec2 g=mix(jEye.xy,vJ.xy,k);
  vec3 n=normalize(cross(dFdx(vJ),dFdy(vJ)));
  if(dot(n,jEye-vJ)<0.)n=-n;
  if(dot(g,g)>43.78*43.78||jEye.z<=0.||vD<=.0)discard;
  float o=-vJ.z;
  float d=vD*(jEye.z+15.*o/(128.+o))/(jEye.z+o);
  d=mix(.05008+.008*d/.06,d,smoothstep(.059,.081,d));
  gl_FragDepth=clamp(.5*(1.+jClip.x+jClip.y/d),.0003,.99995);
  vec3 p=vec3(vJ.x,vJ.y+260.,-vJ.z-46.);
  n.z=-n.z;
  float grain=floor(vT+.5);
  float a=j1(p*.078),b=j1(p*.56),c=j1(p*1.73);
  float grit=.86+.24*a+.18*(b-.5)+.12*(c-.5);
  if(grain<.5){
   grit-=.12*j2(p.y*2.+p.x*.27+5.*a+1.2*b,.27);
   grit+=.23*smoothstep(.64,.8,b);
  }else if(grain==1.||grain==2.){
   float t=grain==1.?p.y+p.z*.38:p.x+p.y*.3;
   grit+=.23*j2(t*2.8+a*2.+b,.16)-.18*j2(t*3.3+1.1*b,.25);
  }else if(grain==3.){
   grit+=.16*j2(p.x*5.+p.z+.8*b,.42)-.16*j2(p.y*6.+p.x*.3,.29);
  }
  float light=jA.x,amber=jA.y,red=jA.z;
  vec3 l=vec3(211.,242.,133.)-p;
  vec3 u=vec3(184.,142.,194.)-p;
  vec3 f=vec3(352.,42.,173.)-p;
  vec3 r=vec3(0.,260.,-36.)-p;
  float wall=min(min(1.,(210.-p.z)/18.),min((p.x+45.)*.054,(515.-p.x)*.055));
  float corner=clamp(min(p.y*.065,(420.-p.y)*.052),0.,1.);
  float top=1.-.45*smoothstep(145.,168.,p.x)*smoothstep(98.,165.,p.z)*(1.-smoothstep(175.,205.,p.y));
  float shadow=(.76+.24*max(0.,wall))*(.58+.42*corner);
  float sky=ray(r,n,.000011)*(.12+light*1.17);
  float slit=ray(u,n,.000063)*(.1+light*(1.92-.47*jB.z));
  float edge=1.-smoothstep(71.,105.,abs(p.y-203.));
  float under=smoothstep(150.,306.,p.x)*(1.-smoothstep(158.,218.,p.y));
  vec3 illum=vec3(.032,.029,.026)+vec3(.18,.205,.246)*light;
  illum+=vec3(.86,.89,1.)*(sky+slit);
  illum+=vec3(1.,.48,.16)*amber*(.13+2.23*ray(l,n,.000091))*(1.-.72*under);
  illum+=vec3(1.,.34,.11)*red*(.04+1.42*ray(f,n,.00013));
  illum+=vec3(.37,.19,.08)*edge*jA.w;
  vec3 col=vC*grit*illum*shadow*top;
  float seep=(1.-smoothstep(9.,52.,p.y-26.*a))*(1.-jB.x);
  col*=mix(vec3(1.),vec3(.58,.68,.62),seep);
  col+=vec3(.016,.012,.008)*seep*smoothstep(.53,.76,c);
  if(grain==4.||grain==6.||grain==9.){
   vec3 eye=normalize(vec3(jEye.x,jEye.y+260.,-jEye.z-46.)-p);
   vec3 h=normalize(eye+normalize(l));
   col+=vec3(1.,.65,.38)*amber*.4*pow(max(0.,dot(h,n)),18.);
   col+=vec3(.3,.36,.42)*light*pow(max(0.,dot(n,eye)),36.);
  }
  if(grain==5.)col+=vec3(1.6,.64,.16)*amber;
  if(grain==8.)col+=vec3(.83,.19,.025)*red;
  if(grain==10.)col+=vec3(.48,.51,.56)*light;
  if(grain==11.)col*=.71;
  if(grain==12.)col+=vec3(.66,.37,.15)*(.14+light*.59);
  if(grain==13.)col*=.56;
  if(grain==14.)col+=vec3(.12,.073,.034)*jB.y;
  if(grain==15.)col+=vec3(.2,.085,.032)*amber;
  col*=.87+.13*smoothstep(0.,8.,43.78-length(g));
  gl_FragColor=vec4(col,1.);
 }
`
export function depth(camera){
 const m=camera.projectionMatrix.elements
 const u={jEye:{value:new T.Vector3()},jA:{value:new T.Vector4()},jB:{value:new T.Vector4()},
  jClip:{value:new T.Vector2(-m[10],m[14])},jPose:{value:Array.from({length:10},()=>new T.Matrix4())}}
 const mat=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:u,vertexShader,fragmentShader})
 return {mat,u}
}
