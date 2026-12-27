import * as T from 'three'
import {espressoCup} from './kitchen.js'
import {rightArm} from './sleeve.js'
import {crema} from './crema.js'
import {icon} from './ui.js'

const V=(...a)=>new T.Vector3(...a)
const {lerp,clamp,smoothstep:ease}=T.MathUtils
const {sin,cos,PI}=Math

function porcelain(blue,liner,remaining){
 // Glaze thickens near the foot. Flecks of ochre and faint tide marks
 // on the lining stay behind as the cup empties.
 for(const [m,inside] of [[blue,false],[liner,true]]){
   m.customProgramCacheKey=()=>inside?'coffee-lining':'coffee-glaze'
   m.onBeforeCompile=shader=>{
     shader.uniforms.remaining=remaining
     shader.vertexShader='varying vec3 pottery;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       pottery=position;
     `)
     shader.fragmentShader='varying vec3 pottery; uniform float remaining;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float a=atan(pottery.x,pottery.z),h=pottery.y;
       vec2 cell=vec2(5.*a,73.*h);
       float fleck=fract(sin(dot(floor(cell*6.),vec2(7.5,18.11)))*315.8);
       float grain=.54*sin(16.*a+sin(h*62.))+.24*cos(66.*a+26.*h)+.22*sin(277.*h+1.9*sin(8.*a));
       ${inside?`
         float foam=0.;
         for(int i=0;i<3;i++){
           float j=float(i),band=.112-.026*j+.0012*grain+.0008*sin(a*7.+j*5.);
           float trail=smoothstep(.0,.23,1.-j/3.-remaining);
           foam+=trail*exp(-450.*abs(h-band))*(.18+.11*grain+.25*fleck*fleck);
         }
         float wet=(1.-smoothstep(.023,.12,h))*(.22+.115*grain*smoothstep(.008,.049,length(pottery.xz)));
         diffuseColor.rgb*=mix(vec3(1.),vec3(.51,.232,.078),clamp(foam+wet,0.,.8));
       `:`
         float flecks=smoothstep(.971,.998,fleck)*.12;
         float shadow=1.-.51*exp(-83.*distance(pottery,vec3(.088,.106,0.)))-.38*exp(-69.*distance(pottery,vec3(.092,.069,.012)));
         diffuseColor.rgb*=clamp(shadow,.48,1.);
         diffuseColor.rgb*=.87+.25*grain+.04*sin(872.*h+grain)+flecks;
         diffuseColor.rgb+=vec3(.06,.09,.092)*pow(max(0.,cos(3.*a-.71)),34.);
       `}
     `)
   }
 }
}

// The foreground has its own close lens. Leave the landscape depth buffer
// intact for contact shadows and keep the cup out of the walls at doorways.
function model(){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(56,1,.012,2)
 const fill=new T.HemisphereLight(0xfff6e9,0xb68865,1.63)
 const key=new T.DirectionalLight(0xffdfb4,2.15)
 const bounce=new T.DirectionalLight(0xffebca,.8)
 bounce.position.set(-.5,.1,1)
 const rim=new T.DirectionalLight(0xffdfa8,1.58)
 rim.position.set(-.62,.52,-.72)
 scene.add(key,bounce,fill,rim)
 const grip=new T.Group()
 const {cup,body,blue,liner}=espressoCup((color,opts)=>new T.MeshStandardMaterial({color,...opts}),true)
 const drink=crema(body)
 const remaining={value:1}
 porcelain(blue,liner,remaining)
 scene.add(grip);grip.add(cup)
 // The handle lies where the forefinger goes through it.
 cup.position.set(.0193,-.0275-.0008,0)
 const arm=rightArm(scene,grip)
 const center=V(),projected=V(),sunDir=V(),inverse=new T.Quaternion()
 const audit=()=>{
   let bad=0,meshes=0
   scene.traverse(o=>{
     if(!o.isMesh)return
     meshes++
     for(const n of o.geometry.attributes.position.array)if(!Number.isFinite(n))bad++
   })
   return {meshes,bad}
 }
 function draw(renderer,camera,sun,skyFill,gray){
   scene.overrideMaterial=gray
   drink.steam.visible=drink.steam.visible&&!gray
   inverse.copy(camera.quaternion).invert()
   sunDir.subVectors(sun.position,sun.target.position).normalize().applyQuaternion(inverse)
   key.position.copy(sunDir);key.intensity=sun.intensity*.88;key.color.copy(sun.color)
   fill.color.copy(skyFill.color);fill.groundColor.copy(skyFill.groundColor)
   fill.intensity=skyFill.intensity*1.15
   bounce.intensity=.34+.34*fill.intensity;rim.intensity=.38+key.intensity*.37
   const auto=renderer.autoClear
   renderer.autoClear=false
   try{renderer.render(scene,eye)}finally{renderer.autoClear=auto}
 }
 function pose(aspect,clock,lift,angle,away,sway,step,amount,wind){
   const narrow=1-ease(aspect,.52,1.36)
   if(eye.aspect!==aspect||!eye.userData.ready){
     eye.aspect=aspect;eye.fov=56+20*narrow
     eye.updateProjectionMatrix()
     const e=eye.projectionMatrix.elements
     // Allocate the near portion of the same depth range to the view model.
     e[10]=e[10]*.71+.29;e[14]*=.71
     eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
     eye.userData.ready=true
   }
   const reach=.350+.036*narrow
   const X=lerp(Math.min(.124,.062*aspect),-.0235,lift)
   const Y=lerp(-.081-.033*narrow,-.083-.022*narrow,lift)
   center.set(X+.017*sin(lift*PI)+sway+.042*away,
       Y+.032*sin(PI*lift)+step-.248*away,
       -lerp(reach,.136+.001*narrow,lift)-.029*sin(lift*PI)-.015*away)
   grip.position.copy(center)
   const pitch=lerp(.36+.268*(1-amount),.16,lift)
   grip.rotation.set(angle+pitch+.036*away,-.23+.203*lift+.33*sway,-.026+.027*lift+.055*sin(PI*lift)+.032*wind,'YXZ')
   arm.pose(lift,wind)
   remaining.value=amount
   drink.update(clock,amount,wind,1-ease(lift,.66,.935),pitch)
   projected.copy(center).project(eye)
   return {x:(projected.x+1)*innerWidth/2,y:(1-projected.y)*innerHeight/2,
     size:innerHeight*.051*eye.projectionMatrix.elements[5]/(-2*center.z)}
 }
 return {pose,draw,audit,report:arm.report}
}

export function espressoWalk(game,s,save,sound){
 const ui=document.createElement('div')
 ui.id='espressoWalk';ui.hidden=true
 ui.innerHTML=`<button class="glass" data-do="sip">${icon('coffee')}<span>Sip</span><i aria-hidden="true"><b></b><b></b><b></b></i><kbd>Q</kbd></button>`
 document.getElementById('hud').append(ui)
 const button=ui.firstElementChild,beans=ui.querySelectorAll('b')
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const count=()=>s.brew===s.day&&Number.isInteger(s.espressoLeft)?clamp(s.espressoLeft,0,3):0
 let phase=count()?'raising':'stowed',t=0,clock=0,last=-1,start=0,shown=false
 let stride=0,strength=0,wind=0,prevYaw=null,beanCount=-1
 let point={x:0,y:0,size:0},hand=null,amount=count()/3
 function enter(p){phase=p;t=0}
 function fresh(){
   s.espressoLeft=3;amount=1
   enter('raising')
   sound('ceramic',.48)
 }
 function sip(){
   if(!shown||phase!=='carry'||!count())return
   start=count();enter('drink');return true
 }
 function hit(x,y){
   if(!shown||phase==='away')return false
   const r=Math.max(32,point.size*1.27)
   return ((x-point.x)/(1.18*r))**2+((y-point.y)/r)**2<1
 }
 function tick(dt,walk,active,hide){
   const left=count()
   if(!left&&(phase==='carry'||phase==='raising'||s.brew!==s.day))enter('stowed')
   const full=left>0||phase!=='stowed'
   game.props.espressoBody.visible=!full
   shown=active&&phase!=='stowed'
   ui.hidden=!shown||hide||!left
   if(!shown){if(prevYaw!==null)ui.parentNode.classList.remove('tasting');prevYaw=null;return}
   if(!hand)hand=model()
   if(beanCount!==left){
     beanCount=left
     beans.forEach((b,i)=>b.classList.toggle('used',i>=left))
     button.setAttribute('aria-label','Sip espresso · '+left+(left===1?' sip':' sips')+' left (Q)')
   }
   ui.parentNode.classList.toggle('tasting',phase==='drink')
   button.disabled=phase!=='carry'
   const speed=walk.route?1:Math.min(1,Math.hypot(walk.vx,walk.vz)*.52)
   strength+=(speed-strength)*(1-Math.exp(-dt*6))
   const turn=prevYaw==null?0:Math.atan2(sin(walk.yaw-prevYaw),cos(walk.yaw-prevYaw))
   wind+=(clamp(turn/Math.max(.001,dt)*.41,-1,1)-wind)*(1-Math.exp(-dt*9))
   prevYaw=walk.yaw;stride+=dt*speed*6.1
   last=t;t+=dt;clock+=dt
   let lift=0,tip=0,away=0
   if(phase==='raising'){
     away=1-ease(t,0,.91)
     if(t>=.92)enter('carry')
   }else if(phase==='drink'){
     lift=ease(t,0,.74)-ease(t,1.36,2.15)
     const tilt=ease(t,.39,1.15)-ease(t,1.31,1.86)
     tip=[0,1.03,.693,.343][start]*tilt
     amount=(start-ease(t,.77,1.36))/3
     if(last<.74&&t>=.74)sound('sip',.7,{last:start===1})
     // Commit at contact. A pause, reload or repeated key never consumes a
     // second sip during the same lift.
     if(last<1.05&&t>=1.05){s.espressoLeft=start-1;save()}
     if(t>=2.15)enter(count()?'carry':'empty')
   }else if(phase==='empty'){
     if(t>=.84)enter('away')
   }else if(phase==='away'){
     away=ease(t,0,.62)
     if(t>=.62){
       enter('stowed');shown=false
       game.props.espressoBody.visible=true
       sound('ceramic',.38);return
     }
   }
   const motion=reduced.matches?0:1-lift
   const sway=(.0055*strength*sin(stride)+.0016*cos(clock*1.9)+.019*wind)*motion
   const step=(.0048*strength*sin(stride*2+.13)+.0021*sin(clock*2.37))*motion
   const angle=tip+.014*motion*sin(stride*.5)*strength
   point=hand.pose(game.camera.aspect,clock,lift,angle,away,sway,step,amount,wind*motion)
 }
 function render(...args){if(shown)hand.draw(...args)}
 function report(){
   return {phase,t,sips:count(),visible:shown,amount,...point,...(shown?hand.report():{})}
 }
 return {get visible(){return shown},fresh,sip,hit,tick,render,report,audit:()=>hand?.audit()}
}
