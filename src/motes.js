import * as T from 'three'
import {ground} from './world.js'
import {snowAt} from './landscape.js'

// What fire, water and rough handling leave in the air and on the ground.
// Vapour is torn into wisps and takes its light from the sky, the sun and
// the nearest lamps. Sparks and drops draw out along their own path.
const {clamp,lerp}=T.MathUtils,UP=new T.Vector3(0,1,0),rand=(a,b)=>a+Math.random()*(b-a)
//     lift m/s², drag, life s, size m, growth m/s, alpha, colour, wind, glow, stops on the floor, look
// Looks: 0 vapour, 1 grain, 2 leaf, 3 streak, 4 ember
const kinds={
 dust:[-.06,1.9,[.8,2.1],[.03,.08],.17,.3,0xcbb592,.5,0,0,0],
 steam:[.42,1.5,[1.1,2.4],[.03,.055],.15,.34,0xe8edef,.7,0,0,0],
 smoke:[.5,1.3,[1.8,3.4],[.02,.04],.13,.42,0x8f9092,1,0,0,0],
 spark:[.25,.5,[.4,1.3],[.004,.008],0,1,0xff9a3c,.7,1,0,4],
 drop:[-9.8,.05,[.7,1.1],[.005,.012],0,.66,0xc3cfd2,.1,0,1,3],
 crumb:[-9.8,.2,[1.4,3],[.005,.011],0,1,0x9b7446,0,0,1,1],
 snow:[-7.5,.6,[1,2],[.012,.034],0,.95,0xf3f6f8,.2,0,1,1],
 fluff:[-.2,2.4,[3,6.5],[.01,.02],0,.92,0xefe6d2,1.6,0,1,1],
 leaf:[-1.2,2.2,[2.2,4.5],[.026,.045],0,1,0xb98132,1.1,0,1,2],
 soil:[-9.8,.3,[1.2,2.4],[.006,.016],0,1,0x4b3524,0,0,1,1],
 chip:[-9.8,.4,[1.5,3],[.008,.018],0,1,0xd9b27c,.1,0,1,2]
}
// Light falling on something thin, for materials that are not lit by three.
const lit=`uniform float day;uniform vec3 sunWay,sunHue,skyHue,lampAt[2],lampHue[2];
 vec3 lamps(vec3 p){vec3 s=vec3(0.);for(int i=0;i<2;i++){vec3 d=lampAt[i]-p;s+=lampHue[i]/(dot(d,d)*3.+.10);}return min(s,vec3(1.7));}`
const noise=`float h21(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
 float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}`

export function daylight({scene,workLights,renderer,camera}){
 const sun=scene.children.find(o=>o.isDirectionalLight),sky=scene.children.find(o=>o.isHemisphereLight)
 const u={day:{value:1},sunWay:{value:new T.Vector3(0,1,0)},sunHue:{value:new T.Color(1,1,1)},skyHue:{value:new T.Color(1,1,1)},lampAt:{value:[new T.Vector3(),new T.Vector3()]},lampHue:{value:[new T.Color(0,0,0),new T.Color(0,0,0)]},scale:{value:600},near:{value:1}}
 const size=new T.Vector2(),to=new T.Vector3()
 // Hue only. How bright the day is comes from the weather.
 const hue=(c,from,k)=>{c.copy(from);const m=Math.max(c.r,c.g,c.b,.01);c.multiplyScalar(k/m)}
 function tick(night,indoors,near){
  u.scale.value=renderer.getDrawingBufferSize(size).y/(2*Math.tan(camera.fov*Math.PI/360))
  u.day.value=lerp(.9,.13,night)*(indoors?.62:1);u.near.value=near
  if(sun){u.sunWay.value.copy(sun.position).sub(to.setFromMatrixPosition(sun.target.matrixWorld)).normalize();hue(u.sunHue.value,sun.color,clamp(sun.intensity/3.4,.15,1))}
  if(sky)hue(u.skyHue.value,sky.color,1)
  workLights.forEach((l,i)=>{if(i<2){u.lampAt.value[i].copy(l.position);u.lampHue.value[i].copy(l.color).multiplyScalar(l.intensity*.16)}})
 }
 return {u,tick}
}

export function motes({scene,camera,wind,air}){
 const N=460,pool=[],free=[]
 const pos=new Float32Array(N*3),tint=new Float32Array(N*4),look=new Float32Array(N*4),pace=new Float32Array(N*3)
 const geo=new T.BufferGeometry(),set=(name,a,n)=>geo.setAttribute(name,new T.BufferAttribute(a,n).setUsage(T.DynamicDrawUsage))
 set('position',pos,3);set('tint',tint,4);set('look',look,4);set('pace',pace,3)
 for(let i=0;i<N;i++){pool.push({i,on:false,x:0,y:0,z:0});free.push(i)}
 // look: size, kind of look, seed, 1 when it belongs to the thing in the hand.
 const paint=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:air.u,
  vertexShader:`attribute vec4 tint,look;attribute vec3 pace;uniform float scale,near;${lit}
   varying vec4 c;varying vec3 k;varying vec3 way;varying vec3 glowing;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);float z=max(.12,-p.z),d=look.x*scale/z;
    c=tint;k=look.yzx;way=vec3(1.,0.,0.);
    if(look.y>2.5){
     // Where it was a moment ago, seen on the screen.
     vec4 q=modelViewMatrix*vec4(position-pace*(look.y>3.5?.030:.011),1.);
     vec2 a=p.xy/z,b=q.xy/max(.12,-q.z),s=(a-b)*scale;float l=min(length(s),90.);
     if(l>.01)way.xy=vec2(s.x,-s.y)/length(s);
     float whole=max(d,1.4)+l;way.z=l/whole;p.xy-=(a-b)*.5*z*(l/max(.01,length(s)));d=whole;
    }else if(look.y<.5)c.a*=smoothstep(.16,.5,z);
    glowing=lamps((modelMatrix*vec4(position,1.)).xyz);
    gl_Position=projectionMatrix*p;if(look.w>.5)gl_Position.z=near*(gl_Position.z+gl_Position.w)-gl_Position.w;
    gl_PointSize=clamp(d,0.,420.);}`,
  fragmentShader:`${lit.split(' vec3 lamps')[0]}${noise}
   uniform mat4 viewMatrix_;varying vec4 c;varying vec3 k;varying vec3 way;varying vec3 glowing;
   void main(){vec2 q=gl_PointCoord-.5;float a,shade=1.;vec3 light=(skyHue*.55+sunHue*.5)*day+glowing;
    if(k.x<.5){
     // A puff: soft in the middle, eaten away from its edge as it ages.
     float s=k.y,o=c.a,age=fract(s);s=floor(s);float t=s*.7+age*1.3;vec2 r=mat2(cos(t),-sin(t),sin(t),cos(t))*q;
     float d=length(q)*2.,n=vn(r*4.6+s*7.3)*.58+vn(r*10.5-s*3.1+vec2(0.,age*2.))*.29+vn(r*21.+s)*.13;
     float body=max(0.,1.-d*d);a=smoothstep(.10+.42*age,.80+.25*age,body*.62+n*.62)*body;
     // Thicker parts catch the light from above and shade what is below.
     float up=vn(r*4.6+s*7.3+(mat2(cos(t),-sin(t),sin(t),cos(t))*vec2(sunWay.x*.05,-.07))*4.6)*.58;
     shade=.80+clamp((n-.29*.5-.13*.5-up)*1.6,-.25,.35)-q.y*.28;
    }else if(k.x<1.5){a=1.-smoothstep(.34,.5,length(q));shade=.92-q.y*.55;}
    else if(k.x<2.5){float s=sin(k.y),o=cos(k.y);q=mat2(o,-s,s,o)*q;a=1.-smoothstep(.4,.5,abs(q.x)*2.1+abs(q.y));shade=.9+.3*sign(q.x)*abs(o);}
    else{
     // A bead drawn out along its path: distance to a short line.
     vec2 u=vec2(dot(q,way.xy),dot(q,vec2(-way.y,way.x)));float half_=way.z*.5,r=max(.02,.5-half_);
     float lead=u.x/max(half_,.001)*.5+.5;u.x-=clamp(u.x,-half_,half_);float d=length(u)/(r*mix(1.,mix(.25,1.,clamp(lead,0.,1.)),way.z));
     float tail=mix(1.,smoothstep(-.5,.35,dot(q,way.xy)),way.z);
     if(k.x<3.5){a=(1.-smoothstep(.55,1.,d))*(.35+.65*tail);
      // Water is dark at its rim and bright where it bends the sky.
      shade=.42+1.15*(1.-smoothstep(.0,.6,length(u/r-vec2(.18,-.2))))+.25*d;light*=mix(1.,1.25,.5);}
     else{float core=1.-smoothstep(.1,.75,d);a=(1.-smoothstep(.4,1.,d))*tail*c.a;if(a<.004)discard;gl_FragColor=vec4(mix(c.rgb*2.2,vec3(4.6,3.1,1.5),core*c.r)*a,0.);return;}
    }
    a*=c.a;if(a<.004)discard;
    gl_FragColor=vec4(c.rgb*light*shade*a,a);}`.replace('uniform mat4 viewMatrix_;','')
 })
 const points=new T.Points(geo,paint);points.name='haze motes';points.frustumCulled=false;points.renderOrder=7;scene.add(points)
 const colour=new T.Color(),gust={x:0,z:0,power:0}
 function emit(kind,{at,n=1,dir=null,speed=.3,spread=.3,color,size=1,floor,box}={}){
  const m=kinds[kind];if(!m)throw new Error('No mote '+kind)
  if(at.distanceToSquared(camera.position)>480)return
  const held=emit.held&&emit.held.distanceToSquared(at)<.16?1:0
  for(let j=0;j<n&&free.length;j++){
   const o=pool[free.pop()];o.on=true;o.kind=m;o.age=0;o.life=rand(m[2][0],m[2][1]);o.size=rand(m[3][0],m[3][1])*size;o.spin=m[10]?rand(0,6.2):Math.floor(rand(1,60));o.rest=false;o.held=held&&!m[9]
   o.x=at.x+(box?rand(-box.x,box.x):0);o.y=at.y+(box?rand(-box.y,box.y):0);o.z=at.z+(box?rand(-box.z,box.z):0)
   const u=rand(0,6.283),up=rand(-1,1),r=Math.sqrt(1-up*up),k=speed*rand(.4,1.1)
   o.vx=(dir?dir.x*k:0)+Math.cos(u)*r*spread*k;o.vy=(dir?dir.y*k:0)+up*spread*k;o.vz=(dir?dir.z*k:0)+Math.sin(u)*r*spread*k
   colour.set(color??m[6]);const shade=rand(.86,1.1);o.r=colour.r*shade;o.g=colour.g*shade;o.b=colour.b*shade
   o.floor=floor??(m[9]?null:-99)
   if(o.floor===null)o.floor=ground(o.x,o.z)+snowAt(o.x,o.z)+.004
  }
 }
 let busy=false
 function tick(dt){
  let live=false
  for(const o of pool){
   const i=o.i
   if(!o.on){if(look[4*i]){look[4*i]=0;tint[4*i+3]=0;live=true}continue}
   live=true;o.age+=dt
   const m=o.kind,shape=m[10]
   if(o.age>=o.life){o.on=false;free.push(i);look[4*i]=0;tint[4*i+3]=0;continue}
   if(!o.rest){
    if(m[7]){wind(o,gust);const k=m[7]*m[1]*dt*1.5;o.vx+=gust.x*k;o.vz+=gust.z*k}
    const drag=Math.exp(-m[1]*dt)
    o.vx*=drag;o.vz*=drag;o.vy=(o.vy+m[0]*dt)*(m[0]<-5?1:drag)
    if(m===kinds.leaf||m===kinds.fluff){o.vx+=Math.sin(o.age*5.3+o.spin)*.5*dt;o.vz+=Math.cos(o.age*4.7+o.spin)*.5*dt}
    // Warm air curls as it rises.
    else if(shape===0||shape===4){const q=o.age*(shape?9:2.6)+o.spin*1.7,k=(shape?.9:.22)*dt;o.vx+=Math.sin(q+o.y*5)*k;o.vz+=Math.cos(q*.83+o.y*4)*k}
    o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.size+=m[4]*dt
    if(m[9]&&o.y<o.floor){
     o.y=o.floor
     // Crumbs and chips hop once or twice before they lie still.
     if(shape!==3&&o.vy<-.7&&m[0]<-5){o.vy*=-.28;o.vx*=.55;o.vz*=.55}
     else{o.rest=true;o.vx=o.vy=o.vz=0;if(shape===3)o.age=Math.max(o.age,o.life-.05)}
    }
   }
   const u=o.age/o.life,fade=shape===0?Math.min(1,o.age*7)*(1-u*u):shape===4?1-u*u*u:1-T.MathUtils.smoothstep(u,.7,1)
   pos[3*i]=o.x;pos[3*i+1]=o.y;pos[3*i+2]=o.z
   if(shape===4){tint[4*i]=1-u*.55;tint[4*i+1]=.52*(1-u)**1.6+.06;tint[4*i+2]=.16*(1-u)**3}
   else{tint[4*i]=o.r;tint[4*i+1]=o.g;tint[4*i+2]=o.b}
   tint[4*i+3]=m[5]*fade
   look[4*i]=o.size;look[4*i+1]=shape;look[4*i+2]=shape===0?o.spin+Math.min(.98,u):m===kinds.leaf&&!o.rest?o.spin+o.age*3:o.spin;look[4*i+3]=o.held?1:0
   pace[3*i]=o.vx;pace[3*i+1]=o.vy;pace[3*i+2]=o.vz
  }
  if(live||busy)for(const a in geo.attributes)geo.attributes[a].needsUpdate=true
  points.visible=live;busy=live
 }
 return {emit,tick,count:()=>pool.filter(o=>o.on).length}
}

// Liquid from a lip to where it lands. From a cup it is a cord that thins and
// comes apart into drops on a long way down, from a pail a sheet with thick
// rims that folds and tears. Everything on it is drawn by the moment it left
// the lip, so the first of it falls, the last of it follows and nothing slides.
export function thread({scene,air}){
 const rings=44,sides=20,at=[],idx=[]
 for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++)at.push(i/rings,j/sides,0)
 for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setIndex(idx)
 const u={...air.u,from:{value:new T.Vector3()},pace:{value:new T.Vector3()},way:{value:new T.Vector3(1,0,0)},fall:{value:.3},size:{value:new T.Vector2(.006,.004)},lip:{value:new T.Vector2(1,0)},big:{value:0},clock:{value:0},gone:{value:1e3},tint:{value:new T.Color()},body:{value:1}}
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,
  vertexShader:`uniform vec3 from,pace,way;uniform vec2 size,lip;uniform float fall,clock,big;varying vec3 n,w,s;varying vec4 k;
   void main(){float along=position.x*1.18-.18,back=max(0.,-along)/.18,t=max(0.,along)*fall,a=position.y*6.28318,c=cos(a),q=sin(a),e=clock-t;
    vec3 v=pace+vec3(0.,-9.81*t,0.),d=normalize(v);s=vec3(-way.z,0.,way.x);vec3 f=normalize(cross(s,d));
    // Drawn together by its own skin, and thinner the faster it falls.
    float held=mix(.40,.36,big),pull=held+(1.-held)*exp(-t*mix(24.,7.,big)),run=(length(v)+.4)/(length(pace)+.4);
    float wide=size.x*pull*(1.+big*(.09*sin(e*13.)+.07*sin(e*31.+1.))),deep=size.y/(run*mix(pull,1.,.4));
    float loose=smoothstep(.12,.36,t)*(1.-big),neck=max(0.,1.+loose*(.42*sin(e*91.)+.34*sin(e*143.+2.))+(1.-big)*.08*sin(e*61.));
    wide*=neck;deep*=neck;
    vec3 o=s*c*wide+f*q*deep*mix(1.,.6+.7*c*c,big);
    float sway=smoothstep(.02,.3,t);
    o+=f*big*size.x*sway*(.16*sin(c*2.7+e*15.)+.10*sin(c*6.1-e*27.))+(s*sin(e*14.)+f*cos(e*11.))*.0045*sway;
    // Its edges leave the round rim higher up.
    float x=min(abs(c*wide),lip.x*.98),up=lip.x-sqrt(lip.x*lip.x-x*x);o+=(vec3(0.,lip.y,0.)-way*sqrt(max(0.,1.-lip.y*lip.y)))*up*exp(-t*5.);
    n=normalize(s*c*deep+f*q*wide);// The first of it is still the surface in the vessel, bending over the rim.
    w=from+pace*t+vec3(0.,-4.905*t*t+back*.35*size.y,0.)-way*back*mix(.012,.07,big)+o;k=vec4(c,e,t,1.-back);
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`${lit}${noise}uniform vec3 tint;uniform float body,big,gone;varying vec3 n,w,s;varying vec4 k;
   void main(){float e=k.y,t=k.z,a1=vn(vec2(k.x*2.6+4.,e*19.)),a2=vn(vec2(k.x*7.3+9.,e*43.)),a3=vn(vec2(k.x*17.,e*96.));
    float end=(a1-.5)*.05*big,here=smoothstep(0.,.03,e+end)*(1.-smoothstep(gone-.045,gone,e+end))*k.w*k.w;if(here<.01)discard;
    vec3 v=normalize(cameraPosition-w),m=normalize(normalize(n)+big*(s*(a1-.5)*1.5+vec3(0.,(a2-.5)*1.3,0.)+(a3-.5)*.5));if(dot(m,v)<0.)m=normalize(m-2.*dot(m,v)*v);
    float f=1.-clamp(dot(m,v),0.,1.),thick=a1*.5+a2*.3+a3*.2,torn=big*smoothstep(.10,.42,t);
    float whole=mix(1.,smoothstep(0.,.10,thick-.44*torn),big),edge=big*smoothstep(.66,.95,abs(k.x));
    float froth=big*smoothstep(.50,.80,a2*.55+a3*.45+.24*torn)*(.30+.70*smoothstep(.02,.24,t));
    vec3 light=(skyHue*.55+sunHue*.5)*day+lamps(w);vec3 ray=reflect(-v,m);
    float spark=pow(max(0.,dot(ray,normalize(sunWay+vec3(0.,.35,0.)))),mix(26.,40.,big));
    // Water bends the ground behind it and mirrors the sky at its flanks.
    float a=mix(.26+.44*f*f+big*(.20+.26*edge+.30*abs(a1-.5)),1.,body);a=mix(a,max(a,.80),froth)*whole*here;
    vec3 c=tint*light*mix(mix(.72-.30*f,.34+1.0*smoothstep(.34,.66,a1*.35+a2*.65),big),1.04-.4*f,max(body,froth))+light*(1.-froth)*(spark*.9+.45*f*f*f*(.4+.6*max(0.,ray.y))+big*(.34*smoothstep(.56,.86,a2)+.22*edge));
    gl_FragColor=vec4(c*a,a);}`}))
 mesh.name='liquid thread haze';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6;scene.add(mesh)
 let start=0,last=-9,time=0,fed=false
 return {
  // from and to in the world, way the level direction it leaves in. o: how
  // wide and thick at the lip, big 0 for a cord and 1 for a sheet, rim and lean
  // of the vessel, body 1 for milk and near 0 for water. True once it lands.
  pour(from,to,way,o){
   const h=Math.max(.02,from.y-to.y),t=Math.sqrt(2*h/9.81),fresh=time-last>.12
   if(fresh)start=time
   last=time;fed=true;u.from.value.copy(from);u.pace.value.set((to.x-from.x)/t,0,(to.z-from.z)/t);u.way.value.copy(way);u.fall.value=t;u.gone.value=1e3
   const k=fresh?1:.2,s=u.size.value;s.x+=(o.wide-s.x)*k;s.y+=(o.thick-s.y)*k;u.lip.value.set(o.rim,o.lean);u.big.value=o.big
   u.tint.value.set(o.color);u.body.value=o.body;mesh.visible=true;return time-start>=t*.92
  },
  tick(dt,now){
   time=now;if(!mesh.visible)return
   u.clock.value=now-start;if(fed)last=now;else u.gone.value=last-start
   fed=false
   if(now-last>u.fall.value+.06)mesh.visible=false
  }
 }
}

// Wet, sooty and dusty patches. Water darkens what it lies on, shines at a
// low angle and dries from the rim inward. Soot is speckled and smeared.
const lasts={wet:[95,.5,0],soaked:[150,.45,.25],soot:[400,.72,1],flour:[260,.7,2],earth:[320,.62,1],chalk:[1e6,.8,2]}
export function stains({scene,air,heat,rain}){
 // Grass that has been watered is dark to the height of its blades, so such a
 // patch has two fainter layers above the first.
 const M=72,layers=[[0,1,1],[.028,.93,.62],[.058,.82,.42]],marks=[],plate=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
 plate.setAttribute('stain',new T.InstancedBufferAttribute(new Float32Array(M*12),4));plate.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(M*9),3))
 const mesh=new T.InstancedMesh(plate,new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:air.u,
  vertexShader:`attribute vec4 stain;attribute vec3 kind;varying vec4 c;varying vec2 p;varying vec3 k,at,up;
   void main(){c=stain;k=kind;p=position.xz;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);at=w.xyz;up=normalize(mat3(instanceMatrix)*vec3(0.,1.,0.));gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`${lit}${noise}
   varying vec4 c;varying vec2 p;varying vec3 k,at,up;
   void main(){float s=k.x,big=vn(p*2.3+s),mid=vn(p*6.5+s*1.7),fine=vn(p*24.+s*2.3);float d=length(p)+(big-.5)*.62+(mid-.5)*.24;
    vec3 view=normalize(cameraPosition-at),glow=lamps(at);float a;
    if(k.y<.5){
     // Damp soaks further than the water that still stands.
     float dry=k.z,edge=.84-.34*dry;a=(1.-smoothstep(edge-.20,edge,d+(fine-.5)*.10))*c.a;
     float pool_=(1.-smoothstep(edge-.52-.4*dry,edge-.30-.4*dry,d))*(1.-dry);
     // Soil drinks it within seconds.
     if(k.y>.1)pool_*=1.-smoothstep(.0,.03,dry);
     if(a<.004)discard;
     vec3 n=normalize(up+vec3(mid-.5,0.,fine-.5)*.09);float f=pow(1.-clamp(dot(n,view),0.,1.),4.);
     vec3 ray=reflect(-view,n);float sun=pow(max(0.,dot(ray,sunWay)),180.)*2.2;
     vec3 shine=(skyHue*day*(.035+.62*f)+sunHue*day*sun+glow*(.03+.35*f))*(.22*a+.78*pool_);
     gl_FragColor=vec4(c.rgb*(day+glow)*a+shine,a);return;
    }
    if(k.y<1.5){
     // Fine specks thrown out from a rubbed middle.
     float ray=vn(vec2(atan(p.y,p.x)*3.2+s,length(p)*1.7)),grain=smoothstep(.50,.78,vn(p*38.+s))*(1.-smoothstep(.45,1.,length(p)+(.5-ray)*.5));
     a=max((1.-smoothstep(.16,.80,d+(.5-ray)*.35))*(.62+.38*fine),grain*.75)*c.a;
    }else a=(1.-smoothstep(.30,.86,d))*(.45+.55*smoothstep(.28,.7,vn(p*30.+s)*.6+mid*.5))*c.a;
    a*=1.-k.z*k.z;if(a<.004)discard;gl_FragColor=vec4(c.rgb*((skyHue*.55+sunHue*.5)*day+glow)*a,a);}`
 }),M*3)
 mesh.name='haze of wet marks';mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh)
 const qa=new T.Quaternion(),qb=new T.Quaternion(),mat=new T.Matrix4(),one=new T.Vector3(),lift=new T.Vector3()
 let next=0,wait=0,now=0,open=0
 // area: square metres that this much more liquid will cover.
 function mark(kind,at,normal=UP,r=.1,c=0x14181a,area=0){
  const [life,alpha,look]=lasts[kind]||lasts.wet
  // Drops that fall together make one wet patch.
  const near=marks.find(o=>o&&o.kind===kind&&o.at.distanceTo(at)<o.r*.6&&now-o.born<life*.6)
  if(near){near.r=area?Math.min(Math.sqrt(near.r**2+area/3.14),.62):Math.min(near.r+r*.13,.42);near.born=now;place(near);return near}
  const o={kind,look,at:at.clone().addScaledVector(normal||UP,.004),n:(normal||UP).clone(),r,color:new T.Color(c),born:now,first:now,life,alpha,seed:Math.random()*40,i:next}
  if(!marks[next])open++
  marks[next]=o;next=(next+1)%M;place(o);mesh.count=Math.max(mesh.count,o.i+1+(look===.25?2*M:0));wait=0;return o
 }
 function place(o){
  qa.setFromUnitVectors(UP,o.n).multiply(qb.setFromAxisAngle(UP,o.seed))
  for(let j=0;j<3;j++){const [up,wide]=layers[j],r=j&&o.look!==.25?0:o.r*wide;mat.compose(lift.copy(o.at).addScaledVector(UP,up),qa,one.set(r,1,r));mesh.setMatrixAt(o.i+j*M,mat)}
  mesh.instanceMatrix.needsUpdate=true
 }
 function tick(dt,t){
  now=t
  if((wait-=dt)>0||!open)return
  wait=.12
  const a=plate.attributes.stain,b=plate.attributes.kind
  for(const o of marks){
   if(!o)continue
   const wet=o.look<1,fast=wet?1+2.5*heat(o.at)-(rain()?.7:0):1
   o.born-=(fast-1)*.12
   const u=clamp((now-o.born)/o.life,0,1)
   for(let j=o.look===.25?2:0;j>=0;j--){const i=o.i+j*M;a.setXYZW(i,o.color.r,o.color.g,o.color.b,u>=1?0:layers[j][2]*o.alpha*Math.min(1,(now-o.first)*4+.2)*(wet?1-u**4:1));b.setXYZ(i,o.seed,o.look,u)}
   if(u>=1){marks[o.i]=undefined;open--}
  }
  a.needsUpdate=b.needsUpdate=true
 }
 return {mark,tick,count:()=>marks.filter(Boolean).length}
}
