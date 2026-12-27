import * as T from 'three'
import {standing} from '../site.js'
import {footing} from './snowpack.js'
import {breeze,windAt} from './forecast.js'

const {min,max,sin,cos,sqrt,PI}=Math
const clamp=x=>x<0?0:x>1?1:x
const roof=(game,x,z)=>max(game.daylight?.rainTop?.(x,z)??-Infinity,game.table?.rainTop?.(x,z)??-Infinity)
export const shelter=(game,x,y,z)=>roof(game,x,z)>y+.012

// A streak ends where the drop is now. A wet impact lies on the ground
// and spreads, a flake turns slowly as the wind catches its broad face.
const vertex=`
 attribute vec4 drift;
 attribute vec4 drop;
 varying vec2 uv0;
 varying vec3 hue;
 varying float strength;
 varying float type;
 uniform vec3 sky;
 void main(){
  vec2 p=position.xy;
  uv0=p;type=drop.w;
  vec3 at=drift.xyz;
  vec4 v=modelViewMatrix*vec4(at,1.);
  float width=drift.w;
  if(type<-.5){
   v=modelViewMatrix*vec4(at+vec3(width*p.x,.006,width*p.y),1.);
   hue=sky*1.15;
  }else if(type<.5){
   vec2 slope=(mat3(modelViewMatrix)*vec3(drop.x,-1.,drop.y)).xy;
   vec2 side=normalize(vec2(slope.y,-slope.x)+vec2(.00001,0.));
   v.xy+=side*p.x*width-slope*(1.-p.y)*width*9.;
   hue=sky;
  }else{
   float ca=cos(drop.x),sa=sin(drop.x);
   v.xy+=mat2(ca,sa,-sa,ca)*p*vec2(width,width*drop.y);
   hue=sky*1.5;
  }
  float distanceToEye=length(v.xyz);
  strength=drop.z*smoothstep(.24,.84,distanceToEye)*(1.-smoothstep(7.,12.8,distanceToEye));
  gl_Position=projectionMatrix*v;
 }`
const fragment=`
 varying vec2 uv0;
 varying vec3 hue;
 varying float strength;
 varying float type;
 void main(){
  float r=length(uv0),a;
  if(type<-.5)a=(1.-smoothstep(.06,.24,abs(r-.71)))*(.75+.25*sin(uv0.y*15.));
  else if(type<.5)a=(1.-smoothstep(.07,.94,abs(uv0.x)))*smoothstep(-1.,.6,uv0.y)*(1.-smoothstep(.65,1.,uv0.y));
  else a=1.-smoothstep(.28,.99,r);
  gl_FragColor=vec4(hue,a*strength);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`

// Two small patches travel with the walkers. Individual drops stay in
// world space. The second patch fills only the part the first cannot see.
export function precipitation(game,phone=false){
 const count=phone?420:980,width=9.8,span=width*width
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
 geo.setIndex([0,1,2,1,3,2])
 const points=new T.InstancedBufferAttribute(new Float32Array(count*8),4).setUsage(T.DynamicDrawUsage)
 const grain=new T.InstancedBufferAttribute(new Float32Array(count*8),4).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('drift',points);geo.setAttribute('drop',grain)
 const sky=new T.Color()
 const mat=new T.ShaderMaterial({uniforms:{sky:{value:sky}},vertexShader:vertex,fragmentShader:fragment,
  side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
 const mesh=new T.Mesh(geo,mat)
 mesh.name='A shower on the slope';mesh.userData.soft=true;mesh.userData.solid=false
 mesh.renderOrder=3;mesh.frustumCulled=false;mesh.visible=false;geo.instanceCount=0
 game.scene.add(mesh)
 const near={y:0,id:'',surface:''},p={x:0,y:0,z:0},gust={}
 const place=new Float64Array(count*2*10)
 let seed=30141,clock=0,used=0,total=0,splash=0,flakes=0
 const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function base(x,z){
  const ways=game.walk?.ways
  if(ways){ways.stand(x,48,z,0,near);if(Number.isFinite(near.y))return near.y}
  standing(x,48,z,0,near)
  return near.id==='ground'?footing(x,z,near.y):near.y
 }
 function draw(x,y,z,r,u,v,a,kind){
  points.setXYZW(used,x,y,z,r)
  grain.setXYZW(used++,u,v,a,kind)
 }
 function patch(eye,side,other,h,amount,share){
  const stop=min(count,Math.ceil(count*amount)),start=side*count
  for(let i=0;i<stop;i++){
   const k=(i+start)*10
   let x=place[k],y=place[k+1],z=place[k+2],age=place[k+3],end=place[k+4]
   let dx=x-eye.x,dz=z-eye.z,far=dx*dx+dz*dz
   if(!age||far>span||y<eye.y-7||y>eye.y+11){
    const a=sample()*PI*2,r=width*sqrt(sample())
    x=eye.x+cos(a)*r;z=eye.z+sin(a)*r
    end=base(x,z)
    const ceiling=roof(game,x,z),low=max(eye.y-5.5,ceiling,end)
    if(low>eye.y+8.5){place[k+3]=0;continue}
    y=low+(eye.y+8.7-low)*(age?.81+.19*sample():sample())
    age=.001;far=r*r
    place[k+5]=sample()<share?1:0;place[k+6]=sample();place[k+7]=sample()*6.28
    place[k+8]=x;place[k+9]=z
   }
   const cold=place[k+5],q=place[k+6],angle=place[k+7]
   const alpha=clamp((span-far)/28)*clamp(count*amount-i)
   if(age<0){
    age=min(0,age+h)
    if(age<0){
     const f=1+age/.18
     if(!other||(x-other.x)**2+(z-other.z)**2>=span){
      draw(x,y,z,.015+.047*f,0,0,.24*(1-f)*alpha,-1);splash++
     }
    }
    place[k+3]=age;continue
   }
   p.x=x;p.y=y;p.z=z;windAt(breeze,p,1,gust)
   const phase=clock*(1.7+q)+angle
   const u=cold?.38*sin(phase)+gust.x*1.2:gust.x*1.9
   const v=cold?.27*cos(phase*.8)+gust.z*1.2:gust.z*1.9
   const speed=cold?.54+q*.87:6.9+q*3.9
   x+=h*u;y-=h*speed;z+=h*v;age+=h
   const cover=roof(game,x,z)
   // No flakes through an intact roof, even on the first frame after a
   // repair. Recheck the lower floor near impact and after any drift.
   if(y<=cover){place[k+3]=0;continue}
   if(y-end<.44||(x-place[k+8])**2+(z-place[k+9])**2>.16){
    end=base(x,z);place[k+8]=x;place[k+9]=z
   }
   if(y<=end){
    age=!cold&&q>.38&&end-y<.7?-.18:0
    y=end+.009
   }else if(!other||(x-other.x)**2+(z-other.z)**2>=span){
    const a=alpha*clamp(age*5)*clamp((eye.y+8.7-y)*.72)
    if(cold){draw(x,y,z,.011+.017*q,phase,.48+.52*sin(phase*.7)**2,a*(.45+.37*q),1);flakes++}
    else draw(x,y,z,.005+.003*q,u/speed,v/speed,a*(.25+.18*q),0)
   }
   place[k]=x;place[k+1]=y;place[k+2]=z;place[k+3]=age;place[k+4]=end
  }
  // Particles retired at the trailing edge of a shower start fresh
  // when another front reaches the valley.
  for(let i=stop;i<total;i++)place[(start+i)*10+3]=0
 }
 let second=false,previous=null
 function tick(dt,w){
  const wet=clamp(w?.rain||0),white=clamp(w?.flakes||0),load=min(1,wet+white)
  used=splash=flakes=0
  if(previous!==w?.day){previous=w?.day;place.fill(0);total=0}
  if(load<=.001){
   if(total){place.fill(0);total=0}
   geo.instanceCount=0;mesh.visible=false;second=false
   return
  }
  const h=min(.08,max(0,dt)),amount=sqrt(load),share=white/(white+wet)
  const eye=game.camera.position,guest=game.tandem?.camera?.position
  clock+=h
  patch(eye,0,null,h,amount,share)
  if(guest)patch(guest,1,eye,h,amount,share)
  else if(second)place.fill(0,count*10)
  second=!!guest;total=Math.ceil(count*amount)
  mesh.visible=used>0;geo.instanceCount=used
  if(!used)return
  const light=game.daylight?.hour?.(),day=clamp(light?.sky??.68)
  sky.setRGB(.07+.51*day,.09+.58*day,.115+.665*day)
  points.clearUpdateRanges();points.addUpdateRange(0,used*4);points.needsUpdate=true
  grain.clearUpdateRanges();grain.addUpdateRange(0,used*4);grain.needsUpdate=true
 }
 return {tick,report(){return {drops:used-splash-flakes,flakes,splash,used}},
  dispose(){mesh.removeFromParent();mat.dispose();geo.dispose()}}
}
