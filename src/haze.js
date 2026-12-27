import * as T from 'three'

// What every surface shares: the air in front of it, and at night the light
// that falls on it from the doors and windows of the cabins. Both live in the
// shader pieces of three itself, so no material has to know about them.
//
// Haze thickens with distance. Mist lies on the valley floor and thins upward,
// so it is worked out along the way from the eye to the surface. Towards a low
// sun it takes the colour of the sun. There is none in a cabin: the piece of the
// way that runs through the nearest one does not count.
//
// Plain float arrays are handed on by reference when three copies a set of
// uniforms. Writing here reaches every material.
const set=n=>({value:new Float32Array(n)})
export const air={airMist:set(4),airSun:set(4),airHalo:set(3),airRoom:set(4),airRoof:set(2),casaRooms:set(8),casaOpen:set(8),casaBack:set(4),casaHue:set(6)}
for(const lib of Object.values(T.ShaderLib))if(lib.uniforms?.fogColor)Object.assign(lib.uniforms,air)

const C=T.ShaderChunk
C.fog_pars_vertex=`#ifdef USE_FOG
 varying vec3 vAirRay;
#endif`
C.fog_vertex=`#ifdef USE_FOG
 vAirRay=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
#endif`
C.fog_pars_fragment=`#ifdef USE_FOG
 uniform vec3 fogColor,airHalo;uniform vec4 airMist,airSun,airRoom;uniform vec2 airRoof;varying vec3 vAirRay;
 #ifdef FOG_EXP2
  uniform float fogDensity;
 #else
  uniform float fogNear,fogFar;
 #endif
 float airBank(float y){return exp(-max(0.,y-airMist.x)*airMist.y);}
#endif`
C.fog_fragment=`#ifdef USE_FOG
 float airFar=length(vAirRay),airWay=max(0.,dot(vAirRay,airSun.xyz)/max(.01,airFar));
 if(airRoof.y>0.){
  vec2 airAt=cameraPosition.xz-airRoom.xy;
  vec3 o=vec3(airAt.x*airRoom.z-airAt.y*airRoom.w,cameraPosition.y-airRoof.x+4.,airAt.x*airRoom.w+airAt.y*airRoom.z);
  vec3 d=vec3(vAirRay.x*airRoom.z-vAirRay.z*airRoom.w,vAirRay.y,vAirRay.x*airRoom.w+vAirRay.z*airRoom.z);
  vec3 side=mix(vec3(-1.),vec3(1.),step(0.,d))*vec3(3.95,4.,2.75);d+=step(abs(d),vec3(1e-4))*2e-4;
  vec3 a=(-side-o)/d,b=(side-o)/d;
  airFar*=1.-airRoof.y*max(0.,min(min(b.x,b.y),min(b.z,1.))-max(max(a.x,a.y),max(a.z,0.)));
 }
 #ifdef FOG_EXP2
  float airShare=fogDensity*airFar;airShare*=airShare;
 #else
  float airShare=smoothstep(fogNear,fogFar,airFar);
 #endif
 if(airMist.z>0.)airShare+=airMist.z*airFar*(airBank(cameraPosition.y)+4.*airBank(cameraPosition.y+vAirRay.y*.5)+airBank(cameraPosition.y+vAirRay.y))/6.;
 airWay*=airWay;airWay*=airWay;
 gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,airHalo,airSun.w*airWay),1.-exp(-airShare));
#endif`

// One opening, seen from outside: q is along the wall, up, and out from it. The
// whole opening glows softly, and the lamp under the ceiling draws its outline
// on the ground.
const spill=`
 uniform vec4 casaRooms[2],casaOpen[2],casaBack;uniform vec3 casaHue[2];
 float casaPane(vec3 q,vec3 n,vec4 hole){
  if(q.z<0.)return 0.;
  vec3 a=vec3(hole.x,.5*(hole.z+hole.w),0.)-q,b=vec3(hole.x*.86,hole.w+.42,-2.7)-q;
  float r=dot(a,a)+.4;
  float soft=hole.y*(hole.w-hole.z)*max(0.,dot(n,a)*.8+.2*sqrt(r))*(q.z+.12)/(r*r);
  vec2 m=abs(mix(q.xy,q.xy+b.xy,q.z/(q.z+2.7))-vec2(hole.x,.5*(hole.z+hole.w)))-vec2(hole.y,.5*(hole.w-hole.z));
  float e=.03+.035*q.z,d=dot(b,b);
  float thrown=(1.-smoothstep(-e,e,m.x))*(1.-smoothstep(-e,e,m.y))*max(0.,dot(n,b))/sqrt(d)*7./(d+1.);
  return (soft*1.5+thrown*.62)*smoothstep(8.5,3.,q.z);
 }
 vec3 casaSpill(vec3 p,vec3 n){
  vec3 sum=vec3(0.);
  for(int i=0;i<2;i++){
   vec4 o=casaOpen[i];vec2 f=p.xz-casaRooms[i].xy,t=casaRooms[i].zw;
   if(casaHue[i].x<.003||dot(f,f)>150.)continue;
   vec3 q=vec3(f.x*t.x-f.y*t.y,p.y,f.x*t.y+f.y*t.x),m=vec3(n.x*t.x-n.z*t.y,n.y,n.x*t.y+n.z*t.x);
   float k=0.;
   if(q.z>2.74){vec3 w=vec3(q.xy,q.z-2.74);k+=o.x*casaPane(w,m,vec4(0.,.7,.12,2.3))+o.y*casaPane(w,m,vec4(-2.38,.46,1.14,2.35))+o.z*casaPane(w,m,vec4(2.38,.46,1.14,2.35));}
   if(q.x>3.94)k+=o.w*casaPane(vec3(q.z,q.y,q.x-3.94),vec3(m.z,m.y,m.x),vec4(0.,.46,1.14,2.35));
   if(q.z<-2.74)k+=casaBack[i]*casaPane(vec3(q.xy,-2.74-q.z),vec3(m.xy,-m.z),vec4(0.,.5,1.36,2.35));
   sum+=casaHue[i]*k;
  }
  return sum;
 }
`
C.lights_pars_begin+=spill
// Three writes the light of every lamp out in full, a dozen times over in each
// shader. None of them throws a shadow, so a loop says the same, and a surface
// is ready in half the time.
C.lights_fragment_begin=C.lights_fragment_begin.replace(/#pragma unroll_loop_start\s+(for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{\s+pointLight = [^\n]*\s+getPointLightInfo[^\n]*)[^]*?#endif(\s+RE_Direct\([^\n]*\s+\})\s+#pragma unroll_loop_end/,'$1$2')
C.lights_fragment_end+=`
 #if defined(RE_Direct)
 if(casaBack.z>.5)reflectedLight.directDiffuse+=material.diffuseColor*casaSpill(cameraPosition+(vec4(geometryPosition,0.)*viewMatrix).xyz,inverseTransformDirection(geometryNormal,viewMatrix));
 #endif`

// Which cabin keeps the mist out. The loft counts once the eye is under the roof.
export function shelter(cabins,built,p){
 let k=0,near=99
 for(let i=0;i<cabins.length;i++){const d=Math.hypot(p.x-cabins[i].x,p.z-cabins[i].z);if(d<near){near=d;k=i}}
 const c=cabins[k],r=air.airRoom.value,x=p.x-c.x,z=p.z-c.z;r[0]=c.x;r[1]=c.z;r[2]=Math.cos(c.angle);r[3]=Math.sin(c.angle)
 const inside=Math.abs(x*r[2]-z*r[3])<4&&Math.abs(x*r[3]+z*r[2])<2.8
 air.airRoof.value[0]=inside?5.4:2.9;air.airRoof.value[1]=built(k)?1-T.MathUtils.smoothstep(near,7,11):0
}
