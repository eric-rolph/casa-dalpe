import * as T from 'three'
import {pastureAt} from './landscape.js'

// Rain and snow, moved by the graphics card. Every drop has its place in a
// block of air that goes along with the walker: a small dense block close by
// and a wide one behind it. The rest of the drops belong to the ground, where
// they burst, and to the eaves, where they gather and fall.
const NEAR=2300,FAR=5200,BURST=2300,DRIP=260,{sin,cos,abs}=Math
export function downpour({scene,cabins,coords}){
 let n=52711
 const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const total=NEAR+FAR+BURST+DRIP,seed=new Float32Array(total*4),spot=new Float32Array(total*4)
 const roofed=(x,z,pad)=>cabins.some(h=>{const u=x-h.x,w=z-h.z,c=cos(h.angle),s=sin(h.angle);return abs(u*c-w*s)<4+pad&&abs(w*c+u*s)<2.8+pad})
 for(let i=0;i<total;i++){
  seed.set([rand(),rand(),rand(),rand()],i*4)
  let kind=i<NEAR?0:i<NEAR+FAR?1:i<NEAR+FAR+BURST?2:3,x=0,y=0,z=0
  if(kind===2){do{x=-29+38*rand();z=-8.8+41*rand()}while(roofed(x,z,.6)||Math.hypot(x-6,z-1)<2.6);y=pastureAt(x,z)}
  // The front eaves have a gutter, which spills over here and there. The back has none.
  if(kind===3){const back=rand()<.72,p=coords(cabins[i%2],-4.2+8.4*(rand()*.93+.035),back?-3.6:3.72);x=p[0];z=p[1];y=back?3.22:3.16}
  spot.set([x,y,z,kind],i*4)
 }
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3])
 geo.setAttribute('seed',new T.InstancedBufferAttribute(seed,4));geo.setAttribute('spot',new T.InstancedBufferAttribute(spot,4));geo.instanceCount=total
 geo.boundingSphere=new T.Sphere(new T.Vector3(),1e5)
 const rooms=cabins.map(h=>new T.Vector4(h.x,h.z,cos(h.angle),sin(h.angle)))
 const u={time:{value:0},snowing:{value:0},gust:{value:new T.Vector2(.9,.35)},hue:{value:new T.Color()},edge:{value:new T.Color()},px:{value:.0016},rooms:{value:rooms},cover:{value:new T.Vector3(1,1,1)}}
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,
  vertexShader:`attribute vec4 seed,spot;uniform float time,snowing,px;uniform vec2 gust;uniform vec4 rooms[2];uniform vec3 cover;varying vec2 st;varying vec3 look;
   float roof(vec3 p){
    for(int i=0;i<2;i++){vec2 f=p.xz-rooms[i].xy;vec2 q=abs(vec2(f.x*rooms[i].z-f.y*rooms[i].w,f.x*rooms[i].w+f.y*rooms[i].z));if((i==0?cover.x:cover.y)>.5&&q.x<4.45&&q.y<3.6&&p.y<5.8-.687*q.y)return 1.;}
    float r=distance(p.xz,vec2(6.,1.));return cover.z>.5&&r<2.55&&p.y<3.78-1.02*r?1.:0.;
   }
   void main(){
    st=vec2(position.x,position.y);look=vec3(0.);gl_Position=vec4(0.,0.,2.,1.);
    float kind=spot.w;vec3 eye=cameraPosition,p,way=vec3(0.,1.,0.);float wide=.002,tall=.4,shown=1.;
    if(kind>1.5){
     if(snowing>.5)return;
     if(kind<2.5){
      float beat=time*(1.5+seed.x)+seed.y,age=fract(beat)*4.4,turn=floor(beat)*2.4;if(age>1.)return;
      p=spot.xyz+vec3(sin(turn),0.,cos(turn))*.1*seed.z;float d=distance(p,eye);if(d>17.||roof(p)>.5)return;
      wide=.016+.03*age;tall=.012+.034*age*(2.-age);shown=(1.-age)*smoothstep(17.,9.,d);look.z=2.;p.y+=.006;
     }else{
      float beat=time*(.55+.5*seed.x)+seed.y,age=fract(beat)*(.55+.5*seed.x)*2.2,drop=min(.5*9.8*age*age,9.);if(drop>spot.y-.02||(spot.x<-9.?cover.y:cover.x)<.5)return;
      p=spot.xyz-vec3(0.,drop,0.);tall=.02+.10*age;wide=.0032;shown=1.5;
     }
    }else{
     vec3 size=kind<.5?vec3(11.,8.,11.):vec3(38.,17.,38.);
     float rate=snowing>.5?.75+.7*seed.w:(kind<.5?7.4:8.6)+1.3*seed.w;
     vec3 drift=vec3(gust.x,-rate,gust.y)*(snowing>.5?vec3(.55,1.,.55):vec3(1.));
     p=seed.xyz*size+drift*time;
     if(snowing>.5)p.xz+=vec2(sin(time*(.7+seed.w)+seed.x*40.),cos(time*(.6+seed.x)+seed.w*40.))*(.13+.2*seed.z);
     p=mod(p-eye,size)-size*.5+eye;
     vec3 far=p-eye;float d=length(far);
     if(roof(p)>.5)return;
     vec3 off=abs(far)/(size*.5);
     shown=smoothstep(.45,1.3,d)*smoothstep(1.,.78,max(off.x,max(off.y,off.z)));
     // The wide block starts where the small one thins out.
     if(kind>.5)shown*=smoothstep(3.2,6.5,d);
     way=normalize(-drift);tall=(kind<.5?.34:.62)*(.75+.5*seed.z);wide=kind<.5?.0019:.0026;
     if(snowing>.5){wide=tall=0.;}
    }
    vec3 to=p-eye;float d=length(to);to/=max(d,.001);
    if(snowing>.5){
     float r=(.008+.012*seed.w*seed.w)*(kind<.5?1.:1.35),drawn=max(r,px*d*.95);look.x=shown*min(1.,r*r/(drawn*drawn)*1.6)*.96;look.z=1.;
     vec4 q=viewMatrix*vec4(p,1.);q.xy+=vec2(position.x,position.y*2.-1.)*drawn;gl_Position=projectionMatrix*q;return;
    }
    if(kind>1.5&&kind<2.5){
     vec4 q=viewMatrix*vec4(p,1.);float drawn=max(1.,px*d*1.6/wide);q.xy+=vec2(position.x*wide,position.y*tall)*drawn;q.z+=.03;
     look.x=shown*.62/drawn;gl_Position=projectionMatrix*q;return;
    }
    float drawn=max(wide,px*d*.62);
    look.x=shown*mix(.5,1.,wide/drawn)*(kind>.5?.36:.44);look.y=tall;
    vec3 side=normalize(cross(way,to));
    gl_Position=projectionMatrix*viewMatrix*vec4(p+way*position.y*tall+side*position.x*drawn,1.);
   }`,
  fragmentShader:`uniform vec3 hue,edge;varying vec2 st;varying vec3 look;
   void main(){
    float a;vec3 c=hue;
    if(look.z>1.5){
     // A burst: a low crown with two or three beads thrown out of it.
     float up=st.y,crown=smoothstep(.34,.0,abs(abs(st.x)-.35-.5*up))*smoothstep(1.,.2,up);
     a=look.x*max(crown,smoothstep(.16,.02,length(st-vec2(.1,.82))));c=mix(hue,edge,.6);
    }else if(look.z>.5){float r=length(vec2(st.x,st.y*2.-1.));a=look.x*smoothstep(1.,.35,r);c=edge;}
    else{float t=clamp(st.y,0.,1.);a=look.x*max(0.,1.-st.x*st.x)*smoothstep(0.,.12,t)*pow(1.-t,.7);c=mix(edge,hue,smoothstep(0.,.5,t));}
    if(a<.004)discard;
    gl_FragColor=vec4(c,a);
   }`}))
 mesh.name='Rain and snow';mesh.frustumCulled=false;mesh.renderOrder=6;mesh.userData.soft=true;mesh.userData.touch='weather';mesh.visible=false;scene.add(mesh)
 return {mesh,tick(t,sky,camera,light,farm,height){
  const on=!!(sky.flakes||sky.rain);mesh.visible=on;if(!on)return
  u.time.value=t%4096;u.snowing.value=sky.flakes?1:0;u.px.value=2*Math.tan(camera.fov*Math.PI/360)/height
  const g=.8+.35*sin(t*.31)+.2*sin(t*.83);u.gust.value.set(g*1.05,g*.42)
  u.cover.value.set(farm&&farm.base.A<8?0:1,farm&&farm.base.B<8?0:1,farm&&farm.camp<2?0:1)
  // A streak is a little bright picture of the sky behind the walker.
  const k=sky.night?1.9:1.13
  for(const c of ['r','g','b']){u.hue.value[c]=Math.pow(Math.min(1,light.haze[c]*k),2.2);u.edge.value[c]=Math.pow(Math.min(1,light.haze[c]*(sky.night?2.5:1.32)),2.2)}
 }}
}
