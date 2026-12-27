import * as T from 'three'
import {scale} from './joinsFold.js'
const {min,max,sin,PI,exp}=Math
const {clamp,smoothstep}=T.MathUtils
const vertexShader=`
 varying vec2 p;
 void main(){
  p=vec2(.11,.468)+(position.xy-vec2(.11,.468))*(4.765/(4.765-position.z));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const fragmentShader=`
 varying vec2 p;
 uniform vec4 edges[48];
 uniform vec4 area[4];
 uniform float power,split;
 void main(){
  vec2 r=vec2(mix(p.x,abs(p.x)-1.15,split),p.y)*vec2(.74,.79);
  float h=1.-smoothstep(.66,1.,length(r));
  if(h<=.001||power<=.0)discard;
  float f=0.;
  for(int i=0;i<4;i++){
   vec4 a=area[i];
   if(a.w<.01||abs(p.x-a.x)>a.z)continue;
   for(int j=0;j<12;j++){
    vec4 b=edges[12*i+j];
    vec2 d=b.zw-b.xy,c=p-b.xy;
    float e=length(c-d*clamp(dot(c,d)/max(.000001,dot(d,d)),0.,1.));
    float w=j==0?.063:j==1?.077:j<4?.029:j<8?.024:j<10?.033:.018;
    float t=a.y*w;
    f=max(f,a.w*(1.-smoothstep(t-.012,t+.014,e)));
   }
  }
  float a=h*power;
  gl_FragColor=vec4(mix(vec3(.62,.259,.062),vec3(.013,.008,.006),f),a*(.33+.18*f));
 }
`
// Receive on masonry and reveals only, including the thinner old blocking.
export function back(o){
 const a=new T.BufferGeometry(),p=[],ix=[]
 const x=2.24-o.at,u=x-o.size[0]/2,v=x+o.size[0]/2,y=o.sill-1.04,b=y+o.size[1]
 const front=-.027,deep=-.438
 function patch(x0,y0,z0,x1,y1,z1,k){
  const at=p.length/3
  if(k===1)p.push(x0,y0,z0,x1,y0,z0,x1,y1,z1,x0,y1,z1)
  else p.push(x0,y0,z0,x1,y0,z1,x1,y1,z1,x0,y1,z0)
  ix.push(at,at+1,at+2,at,at+2,at+3)
 }
 patch(-1.65,-1.02,front,u,1.02,front)
 patch(v,-1.02,front,1.65,1.02,front)
 patch(u,-1.02,front,v,y,front)
 if(b<1.02)patch(u,b,front,v,1.02,front)
 if(o.leaf==='filled')patch(u,y,deep,v,b,deep)
 for(const t of [u,v])patch(t,y,front,t,b,deep)
 patch(u,y,front,v,y,deep,1)
 if(b<1.02)patch(u,b,front,v,b,deep,1)
 a.setAttribute('position',new T.Float32BufferAttribute(p,3));a.setIndex(ix)
 return a
}
// Heights in metres in the plane of the plaster.
export function fall(game,book){
 const {camera,walk}=game,reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 let layer=null,strength=0,reach=0,rise=0,day=0,caught=false,drawn=false,close=false,stood=0,was=false
 const tmp=new T.Vector3(),way=new T.Vector3(),target=new T.Vector3(2.24,1.04,-.615)
 const area=Array.from({length:4},()=>new T.Vector4())
 const edges=Array.from({length:48},()=>new T.Vector4())
 const power={value:0},split={value:0}
 let last=''
 function build(o){
  const key=[o.at,...o.size,o.sill,o.leaf].join()
  if(key===last)return
  last=key;split.value=Number(o.leaf!=='filled')
  if(layer){layer.geometry.dispose();layer.geometry=back(o);return}
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{edges:{value:edges},area:{value:area},power,split},
   depthTest:true,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true})
  layer=new T.Mesh(back(o),mat)
  layer.position.copy(target);layer.rotation.y=PI
  layer.userData.solid=false;layer.renderOrder=2
  game.scene.add(layer);game.name?.('joins.m',layer)
 }
 function pin(n,x,height,v,tilt,lift,pull,breadth=1){
  const h=height*.98,y=-1.01,at=n*12
  area[n].set(x,h,h*.34,v)
  const a=tilt*.038,seat=(1-lift)*.32,waist=.53-seat,shoulder=.795-seat
  function line(j,u,h0,p,h1){
   const d=edges[at+j]
   d.set(x+u*h,y+h0*h,x+p*h,y+h1*h)
  }
  line(0,a*1.4,.886-seat,a*1.4,.956-seat)
  line(1,0,waist,a,shoulder)
  line(2,a,shoulder,a*1.4,.89-seat)
  line(3,a-.07*breadth,shoulder,a+.07*breadth,shoulder)
  for(let k=0;k<2;k++){
   const t=k?1:-1,u=t*.061,elbow=a+t*(.099+.053*pull),end=a+t*(.058-.044*pull)
   line(4+k*2,a+u,shoulder,elbow,shoulder-.14+.26*pull)
   line(5+k*2,elbow,shoulder-.14+.26*pull,end,shoulder-.23+.404*pull)
   const knee=u+seat*.31
   line(8+k,u*.65,waist,knee,.24-seat*.14)
   line(10+k,knee,.24-seat*.14,u+seat*.37,.017)
  }
 }
 function reset(){
  drawn=was=caught=close=false;rise=reach=strength=0;stood=0
  if(layer)layer.visible=false
 }
 function draw(dt,n,quiet,near,engaged,snow){
  const w=book.w
  if(day!==w.day){reset();day=w.day}
  const valid=w.mark[4]&&w.mark[5]&&w.good[0]>=3&&n.at>=3&&snow&&quiet&&!engaged&&w.gap[0]<8
  if(!valid||walk.seat?.lying||walk.data.room!=='S.hill'){
   if(drawn||strength>0)reset()
   return
  }
  if(w.flare&&w.flare!==day){
   if(w.once!==n.year&&n.year>0){w.once=n.year;book.save()}
   return
  }
  const dot=target.distanceTo(camera.position)
  const facing=camera.getWorldDirection(tmp).dot(way.copy(target).sub(camera.position))/max(.01,dot)
  if(!drawn){
   if(near<1.35||dot<.65||w.flare===day||facing<.56)return
   drawn=true
   build(game.store.plan.sole.open['S.hill.hay'])
  }
  if(near<1.12&&strength>.45)close=true
  if(close){
   strength=max(0,strength-dt*.63);power.value=strength
   if(!strength)reset()
   return
  }
  const on=facing>.47&&dot>.43
  if(on){
   if(!was){
    if(!(w.film&1)){game.sound?.('wood',.068);w.film|=1;book.save()}
    was=true
   }
   const old=strength
   strength=min(1,strength+dt*.38)
   if(old<.46&&strength>=.46&&!(w.film&2)){game.sound?.('bowl',.052);w.film|=2;book.save()}
   reach=min(1,reach+dt*(strength>.66?.19:0))
   rise=min(1,rise+dt*(reach>.52?.14:0))
   if(!walk.seat&&reach>.41)stood=min(1,stood+dt*1.45)
   else if(walk.seat)stood=0
   if(stand()&&!caught){
    caught=true;w.flare=w.day;w.once=n.year;book.save()
   }
  }
  layer.visible=true;power.value=smoothstep(strength,.08,1)
  const left=!!split.value,p=left?1.34+clamp((2.13-walk.data.x)*.18,-.06,.07):clamp((2.13-walk.data.x)*.43,-.26,.285)
  const level=1-(1.635-camera.position.y)/(.32*1.78*.98)
  pin(0,p,1.78,1,0,clamp(level,0,1),.05)
  const lift=reduce?.19:sin(PI*reach)**2
  pin(1,left?.936:.62,scale(0,w)*.031,smoothstep(reach,0,.26),1,1,lift)
  pin(2,left?-1.29:-.69,1.81,smoothstep(rise,0,.27),-1,1,reduce?.05:sin(PI*rise)*.31,1.13)
  pin(3,left?-.938:-1.04,scale(3,w)*.031,smoothstep(rise,.17,.39),.5,1,.12)
  const up=reduce?0:(1-smoothstep(rise,.29,.79))*.55
  for(let i=36;i<48;i++){edges[i].y+=up;edges[i].w+=up}
 }
 function stand(){return rise>.39&&stood>.5}
 const report=()=>[strength,reach,rise,stood,Number(caught),level(),area[0].y,area[1].y]
 function level(){return edges[0].w-edges[10].w}
 return {draw,reset,report,get offset(){return -72*smoothstep(strength,.24,.92)},get value(){return strength},
  dispose(){if(!layer)return;game.name?.('joins.m',null);layer.removeFromParent();layer.material.dispose();layer.geometry.dispose();layer=null}}
}
