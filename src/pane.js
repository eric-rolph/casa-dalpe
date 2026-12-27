import * as T from 'three'
import {weave} from './houses.js'
import {friction} from './sound.js'

// Sash measurements are in metres. Each texel on the glass is a 5 mm square.
const W=252,H=160,w=W/200,h=H/200,rad=.105,clamp=T.MathUtils.clamp

function sash(r){
 const wood=r.wood(0xa56942),oak=r.wood(0x784128),lip=r.wood(0xd09056)
 const iron=r.metal(0x413b36),gold=r.metal(0xe4b465),brown=r.wood(0x593321)
 const post=(m,x,y,z,width,length,depth,vertical)=>{
  const o=r.box(m,[x,y,z],[length,width,depth],Math.min(width*.4,.005))
  if(vertical)o.rotation.z=Math.PI/2
 }
 for(const s of [-1,1]){
  post(wood,s*(w/2+.048),0,-.004,.096,h+.184,.076,true)
  post(oak,0,s*(h/2+.046),-.004,.092,w,.076,false)
  for(const [m,d,width,z] of [[brown,.008,.016,.016],[lip,.018,.016,.032],[wood,.032,.012,.039]]){
   post(m,0,s*(h/2+d),z,width,w+2*d,.015,false)
   post(m,s*(w/2+d),0,z,width,h+2*d,.015,true)
  }
  // Two forged corner straps on the hinge side, oak pegs on the other.
  const x=-w/2-.068,y=s*(h/2+.063)
  post(iron,x+.074,y,.04,.028,.18,.011,false)
  post(iron,x,y-s*.052,.04,.031,.133,.011,true)
  r.rod(iron,[x-.028,y-.047,.043],[x-.028,y+.047,.043],.013)
  for(const [u,v] of [[x,y],[x+.07,y],[x+.139,y],[x,y-s*.087]])
   r.sphere(gold,[u,v,.045],[.0075,.0075,.004])
  r.rod(brown,[-x,y,.031],[-x,y,.035],.012)
  r.rod(lip,[-x,y,.034],[-x,y,.037],.009)
  r.box(brown,[s*.472,-.54,0],[.15,.094,.24],.008)
 }
 const x=w/2+.067
 r.box(iron,[x,0,.04],[.045,.171,.011],.005)
 for(const s of [-1,1]){
  r.sphere(gold,[x,s*.071,.045],[.006,.006,.004])
  r.rod(gold,[x,s*.053,.04],[x-.01,s*.053,.083],.009)
 }
 r.rod(gold,[x-.01,-.055,.082],[x-.01,.055,.082],.011)
}

// Gathered linen, folded twice, with a pair of madder stripes woven into the hem.
function linen(r){
 const rag=r.group(),map=weave('ticking')
 const mat=r.mat(0xffffff,{map,bumpMap:map,bumpScale:.001,vertexColors:true,side:T.DoubleSide})
 for(let j=0;j<3;j++){
  const g=new T.PlaneGeometry(1,1,52,46),{position:p,uv}=g.attributes,colors=[]
  for(let i=0;i<p.count;i++){
   const u=uv.getX(i),v=uv.getY(i),x=u-.5,y=v-.5
   const slack=Math.sin(17*u+3*v)+.3*Math.cos(38*u-v*2),rise=Math.sin(3.14159*u)*Math.sin(3.14159*v)
   const z=.011*j+.008+(.006+.004*j)*slack*(1-.65*rise)+.039*rise
   p.setXYZ(i,x*.206*(1-.21*rise)+.008*Math.sin(8*v+j)+.006*y,
    y*.177-.022*x*x+.008*Math.sin(8*u+v)+.016*j+.014*slack*y,z)
   const band=Math.min(u,1-u)
   const c=new T.Color(band>.06&&band<.117||band>.14&&band<.16?0xa83c28:0xffecc8)
   c.multiplyScalar((.63+.16*j)*(.94+.075*slack)).toArray(colors,3*i)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const fold=r.mesh(g,mat,[0,-.016,0],rag)
  fold.rotation.z=(j-1)*.15;fold.castShadow=false
 }
 return rag
}

function glass(r,mask){
 // A small, defocused sample of the scene gives the condensation its colour.
 // As it clears, the actual animated world behind the glass shows through.
 const fog=new T.WebGLRenderTarget(2,2,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const {renderer}=r.game
 let aspect=0
 r.update(t=>{
  if(t<.002||r.camera.aspect===aspect)return
  aspect=r.camera.aspect
  const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate
  fog.setSize(Math.max(1,Math.round(192*aspect)),192)
  // Only the window steps aside. One lamp less in the scene, and every
  // material was compiled anew, which stopped the game for half a minute.
  const off=r.root.children.filter(o=>o.visible&&!o.isLight);for(const o of off)o.visible=false
  try{
   renderer.setRenderTarget(fog);renderer.render(r.scene,r.camera)
  }finally{
   renderer.setRenderTarget(old);for(const o of off)o.visible=true;renderer.shadowMap.needsUpdate=shadow
  }
 })
 r.cleanup(()=>fog.dispose())
 const uniforms={motion:{value:0},clearance:{value:mask},backgroundView:{value:fog.texture},
  sun:{value:r.state.hour===3?.26:1},hand:{value:new T.Vector2(2,2)},dry:{value:0}}
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec2 st; varying vec4 clip;
   void main(){
    st=uv;
    clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position=clip;
   }`,
  fragmentShader:`
   varying vec2 st; varying vec4 clip;
   uniform sampler2D clearance,backgroundView;
   uniform float motion,sun,dry;
   uniform vec2 hand;
   float hash(vec2 q){
    vec3 p=fract(q.xyx*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
   float noise(vec2 q){
    vec2 id=floor(q),f=fract(q);f=f*f*(3.-2.*f);
    return mix(mix(hash(id),hash(id+vec2(1.,0.)),f.x),
      mix(hash(id+vec2(0.,1.)),hash(id+1.),f.x),f.y);
   }
   // One bead per irregular cell. The largest slip down the surface and leave
   // a thin, tapering channel above them.
   vec3 drop(vec2 q,float slip){
    q.y+=slip*motion*.084;
    q.y+=hash(vec2(floor(q.x),7.));
    vec2 id=floor(q),p=fract(q)-.5;
    float k=hash(id);
    p.x+=.68*(hash(id+42.)-.5)+slip*.016*sin(11.*p.y+id.y);
    p.y+=.46*(hash(id+13.)-.5);
    float radius=.014+.116*k*k;
    p.y*=1.+slip*2.7;
    p/=radius;
    float d=length(p);
    float aa=clamp(fwidth(d),.09,.95);
    float bead=1.-smoothstep(1.-aa,1.+aa,d);
    float shine=1.-smoothstep(.08,.47+aa,length(p-vec2(-.28,.36)));
    float trail=slip*(1.-smoothstep(.0,.62,abs(p.x)))*smoothstep(.2,1.,p.y)*(1.-smoothstep(1.,6.,p.y));
    return vec3(bead,shine+bead*max(0.,-p.y-.15)*.45,trail);
   }
   void main(){
    vec2 p=(st-.5)*vec2(1.26,.8);
    vec2 screen=clip.xy/clip.w*.5+.5;
    float fine=noise(p*452.);
    float cloudy=noise(p*5.)*.54+noise(p*19.)*.28+noise(p*87.)*.18;
    float wipe=texture2D(clearance,st).r+(fine-.5)*.085;
    float wet=(1.-smoothstep(.16,.86,wipe))*(1.-dry);
    float rim=(1.-smoothstep(.0,.085,abs(wipe-.82)))*(1.-dry);
    vec3 drops=drop(p*vec2(15.,4.),1.)+.81*drop(34.*p,0.)+.53*drop(73.*p,0.);
    vec3 blur=texture2D(backgroundView,screen+(fine-.5)*.012,2.1).rgb;
    vec3 mist=vec3(.41,.56,.61)*sun*(.53+.36*st.y+.46*cloudy+.14*(fine-.5));
    vec3 col=mix(mist,blur,.38);
    float stripe=st.x-.31*st.y;
    float glint=1.-smoothstep(.0,.074,abs(stripe-.13));
    float gleam=1.-smoothstep(.0,.01,abs(stripe-.22));
    float shade=1.-smoothstep(.065,.135,length(p-hand));
    float edge=min(.63-abs(p.x),.40-abs(p.y));
    col*=.73+.27*smoothstep(0.,.036,edge);
    col*=1.-.53*shade-.42*drops.r-.19*drops.b;
    col+=sun*(drops.g*.95+rim*.32+.09*glint+.046*gleam);
    float film=.025+.07*glint+.045*gleam+.19*shade+.23*rim;
    float alpha=mix(film,.975-.24*drops.b-.18*drops.r,wet);
    gl_FragColor=vec4(col,alpha);
   }`})
 const pane=r.mesh(new T.PlaneGeometry(w,h),m)
 pane.renderOrder=9
 return uniforms
}

// Run lengths keep even fine, soft-edged strokes compact in the local save.
function encode(data){
 let bytes=''
 for(let i=0;i<data.length;){
  let j=i+1
  while(j<data.length&&j-i<255&&data[j]===data[i])j++
  bytes+=String.fromCharCode(j-i,data[i]);i=j
 }
 return btoa(bytes)
}
function restore(saved,data){
 if(typeof saved!=='string'||saved.length>data.length*3)return
 try{
  const bytes=atob(saved)
  let pos=0
  for(let i=0;i<bytes.length;i+=2){
   const next=pos+bytes.charCodeAt(i)
   data.fill(bytes.charCodeAt(i+1),pos,next);pos=next
  }
  if(pos!==data.length)data.fill(0)
 }catch{data.fill(0)}
}

export function wipe(r){
 const {root,layer,camera,state}=r
 root.position.set(-4.39,1.455,8.27)
 root.rotation.y=-.793
 root.translateZ(.195);root.rotateX(-.078)
 sash(r)
 const data=new Uint8Array(W*H)
 restore(state.pane,data)
 const mask=new T.DataTexture(data,W,H,T.RedFormat)
 mask.minFilter=mask.magFilter=T.LinearFilter;mask.needsUpdate=true
 const u=glass(r,mask),rag=linen(r),rub=friction('fibre')
 r.light([-.48,.46,.68],.38,1.95)
 let aspect
 function frame(){
  aspect=camera.aspect
  const d=Math.max(1,.57/aspect)
  r.view([-.51*d,-.368*d,1.116*d],[.068,0,0],57,root,.001)
 }
 frame()
 const header=layer.querySelector('small'),bar=layer.querySelector('.track b')
 const ray=new T.Raycaster(),inv=new T.Matrix4().copy(root.matrixWorld).invert()
 const project=(x,y)=>{
  const p=root.localToWorld(new T.Vector3(x,y,0)).project(camera)
  return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
 }
 let covered=data.reduce((n,v)=>n+(v>=128),0),done=false,dirty=false,last=null
 let active=null,assist=0,nextSave=0,rotation=0
 const coverage=()=>done?1:covered/data.length
 let hint=matchMedia('(pointer:coarse)').matches?'Wipe the glass with one finger':'Drag the cloth across the glass · or hold Space'
 layer.dataset.mode='wipe'
 r.hint(hint)
 r.detailStatus=()=>({mode:'wipe',hint,done,ready:!done,coverage:coverage(),phase:coverage(),
  center:project(0,0),corners:[project(-w/2,h/2),project(w/2,h/2),project(w/2,-h/2),project(-w/2,-h/2)]})
 function status(){
  const pct=Math.round(coverage()*100)
  header.textContent='Carpenter’s bench   /   '+pct+'% clear'
  bar.style.width=pct+'%'
 }
 status()
 function save(){
  if(dirty&&!done){state.pane=encode(data);r.save();dirty=false}
 }
 function stop(){
  const id=active
  active=null;last=null
  if(typeof id==='number'&&layer.hasPointerCapture(id))layer.releasePointerCapture(id)
  rub.stop();layer.classList.remove('held');save()
 }
 function position(x,y){
  rag.position.set(x,y,Math.abs(x)>.51||Math.abs(y)>.29?.051:.009)
  u.hand.value.set(x,y)
 }
 position(.48,-.32)
 function stroke(x,y,pressure=.5){
  if(done)return
  position(x,y)
  const ax=last?.x??x,ay=last?.y??y,dx=x-ax,dy=y-ay,len=dx*dx+dy*dy
  if(last&&!len)return
  last={x,y}
  if(len){
   rub.slide('cloth',Math.sqrt(len)*.46,x,.26*pressure)
   rotation=clamp(9*dx-4*dy,-.42,.42)
  }else r.sound('cloth',.28)
  // Exact distance to the swept segment fills the gaps even at low frame rates.
  const reach=rad+.018
  const x0=Math.max(0,Math.floor((w/2+Math.min(ax,x)-reach)*200))
  const y0=Math.max(0,Math.floor((h/2+Math.min(ay,y)-reach)*200))
  const x1=Math.min(W,Math.ceil((w/2+Math.max(ax,x)+reach)*200))
  const y1=Math.min(H,Math.ceil((h/2+Math.max(ay,y)+reach)*200))
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
   const index=i+j*W
   if(data[index]===255)continue
   const a=(i+.5)/200-w/2-ax,b=(j+.5)/200-h/2-ay
   const f=clamp((a*dx+b*dy)/(len||1),0,1)
   const d=Math.sqrt((a-f*dx)**2+(b-f*dy)**2)
   const value=Math.round(255*clamp(.5+(rad-d)/.036,0,1))
   if(value<=data[index])continue
   if(value>=128&&data[index]<128)covered++
   data[index]=value;dirty=true
  }
  mask.needsUpdate=true
  if(coverage()>=.875){
   done=true;stop();delete state.pane;r.earn()
   rag.visible=false;u.hand.value.set(2,2)
   hint=matchMedia('(pointer:coarse)').matches?'Tap to put the cloth down':'Click or press Space to put the cloth down'
   r.hint(hint);r.sound('success',.66)
   r.tween(.56,t=>{u.dry.value=t})
  }
  status()
 }
 function pointer(e){
  if(done){
   if(e.type==='pointerdown'&&e.button===0&&!e.target.closest('button')){
    e.preventDefault();r.finish()
   }
   return
  }
  if(active!==null&&e.pointerId!==active)return
  ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
  const {origin,direction}=ray.ray.applyMatrix4(inv)
  const p=origin.addScaledVector(direction,-origin.z/direction.z)
  if(!Number.isFinite(p.x+p.y))return
  const x=clamp(p.x,-w/2,w/2),y=clamp(p.y,-h/2,h/2)
  if(e.type==='pointerdown'){
   if(active!==null||e.button!==0||e.target.closest('button')||Math.hypot(x-p.x,y-p.y)>.13)return
   active=e.pointerId;layer.setPointerCapture(active);layer.classList.add('held')
  }
  if(active===e.pointerId)stroke(x,y,e.pressure||.5)
  else if(e.pointerType!=='touch'&&x===p.x&&y===p.y)position(x,y)
 }
 const ctl=new AbortController()
 const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:ctl.signal})
 on(layer,'pointerdown',pointer);on(layer,'pointermove',pointer)
 on(layer,'pointerup',e=>{if(e.pointerId===active){pointer(e);stop()}})
 for(const type of ['pointercancel','lostpointercapture'])on(layer,type,e=>{if(e.pointerId===active)stop()})
 on(window,'blur',stop);on(window,'pagehide',save)
 on(window,'keydown',e=>{
  if(e.code!=='Space'||e.repeat||e.target.tagName==='BUTTON'||active!==null)return
  e.preventDefault()
  if(done){r.finish();return}
  active='Space';layer.classList.add('held')
 })
 on(window,'keyup',e=>{if(active==='Space'&&e.code===active)stop()})
 r.cleanup(()=>{ctl.abort();stop();mask.dispose()})
 r.update((t,dt)=>{
  if(camera.aspect!==aspect)frame()
  u.motion.value=t
  if(active==='Space'){
   assist+=dt/.92
   const row=Math.min(4,Math.floor(assist)),v=Math.min(1,assist-row)
   stroke(-.573*Math.cos(Math.PI*(row+v)),.326-.163*(row+Math.max(0,(v-.83)/.17)))
   if(assist>=5&&!done){assist=0;last=null}
  }
  rag.rotation.z+=(-.19+rotation-rag.rotation.z)*(1-Math.exp(-dt*15))
  rotation*=Math.exp(-dt*4)
  rag.scale.z+=((active!==null?.71:1)-rag.scale.z)*(1-Math.exp(-dt*19))
  if(dirty&&t>nextSave){save();nextSave=t+.86}
 })
}
