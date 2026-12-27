import * as T from 'three'
import {beechLeaf} from './beechLeaf.js'
import {panelState,passTime,drift,capacity} from './leafFall.js'

const {sin,cos,PI,min,max}=Math
const autumn=[0xa1451c,0xdb7921,0xad5621,0xd99d29,0xc25519,0xeeba42]
const green=[0x87a537,0xacf050,0xc5ad39,0x98ad42,0xe3ba36,0x759438]
export const tilt=day=>-.689+cos((day-8)*PI/16)*.25

// The walk, the brush and the tilt mechanism share one piece of glass.
// Only the brush is put away on exit. No world geometry enters rig disposal.
export function solarGlass(game,s,save,sound){
 const {panel,crank,pin,stand}=game.props
 const spot=game.spots.find(o=>o.id==='solar')
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide})
 // Warm rim light from the tent on the turned-up edges at moonrise.
 const lantern={value:0}
 mat.onBeforeCompile=shader=>{
   shader.uniforms.lantern=lantern
   shader.vertexShader='attribute float margin; varying float rim;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n rim=margin;')
   shader.fragmentShader='uniform float lantern; varying float rim;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
     'outgoingLight+=vec3(.18,.096,.024)*lantern*(.115+rim);\n #include <opaque_fragment>')
 }
 const types=Array.from({length:6},(_,i)=>{
   const mesh=new T.InstancedMesh(beechLeaf(i),mat,2*capacity)
   mesh.name='Windfall '+i;mesh.count=0;mesh.receiveShadow=true
   mesh.frustumCulled=false;stand.add(mesh)
   return mesh
 })
 // Soft contact under each curled blade, smaller than a shadow map texel.
 const c=document.createElement('canvas');c.width=c.height=64
 const ctx=c.getContext('2d'),tone=ctx.createRadialGradient(32,32,0,32,32,32)
 tone.addColorStop(0,'#000e');tone.addColorStop(.54,'#000a');tone.addColorStop(1,'#0000')
 ctx.fillStyle=tone;ctx.fillRect(0,0,64,64)
 const shade=new T.InstancedMesh(new T.PlaneGeometry(.128,.176),new T.MeshBasicMaterial({
   map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.71
 }),capacity)
 shade.frustumCulled=false;shade.material.userData.contact=true;panel.add(shade)
 const obj=new T.Object3D(),color=new T.Color(),brown=new T.Color(0x7c431e),lit=new T.Color(0xffbd55)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let fall,arrival=null,dirty=false
 const flung=new Map()
 const charged=()=>s.aligned===s.day
 const dirtyGlass=()=>fall.leaves.length>0
 function prompt(){
   spot.verb=dirtyGlass()?(charged()?'Brush off the leaves':'Sweep and angle the panel'):charged()?'Glass clear · lamp charged':'Angle towards the sun'
 }
 function sync(){
   const changed=fall!==panelState(s)
   fall=s.leafFall
   lantern.value=s.hour===3?1:0
   panel.rotation.x=charged()?tilt(s.day):-.78
   crank.rotation.x=charged()?4.9:0
   pin.position.z=charged()?.073:.298
   if(changed||passTime(s)){
     flung.clear();arrival=null
   }
   draw()
   prompt()
 }
 function place(l,x,y,z,rx,ry,rz,angle=panel.rotation.x){
   const mesh=types[l.id%types.length],index=mesh.count++
   obj.position.set(x,y*cos(angle)-z*sin(angle),y*sin(angle)+z*cos(angle))
   obj.rotation.set(angle+rx,ry,l.spin+rz)
   obj.scale.setScalar(l.size)
   obj.updateMatrix()
   mesh.setMatrixAt(index,obj.matrix)
   color.setHex((l.season===0?autumn:green)[l.pigment])
   color.lerp(brown,min(.86,(s.day-l.day)*.092))
   if(s.hour===3)color.lerp(lit,.31)
   mesh.setColorAt(index,color)
   if(angle&&z<.076){
     obj.position.set(x-.004,y-.006,.05526)
     obj.rotation.set(0,0,l.spin+rz)
     obj.updateMatrix()
     shade.setMatrixAt(shade.count++,obj.matrix)
   }
 }
 function draw(){
   shade.count=0
   for(const mesh of types)mesh.count=0
   for(const l of fall.leaves){
     if(l!==arrival?.leaf){place(l,l.x,l.y,.0556,0,0,0);continue}
     // Descend in world space, then catch on the glass and slip downslope.
     const t=arrival.time,h=max(0,1-t),slide=max(0,1.25-t)
     const wave=sin(13*h+l.spin),sway=sin(7*h)
     const height=h*(1.93+.09*wave)
     const x=l.x+h*(.46*wave-.67)+.09*sway
     const y=l.y+height*cos(panel.rotation.x)+.087*slide
     const z=.0556-height*sin(panel.rotation.x)+.14*h*sway
     place(l,x,y,z,h*sin(h*17)*1.3,.96*sin(h*9),h*5+slide*.27)
   }
   shade.instanceMatrix.needsUpdate=true
   for(const l of fall.swept){
     // The crank can turn while the last leaves are still tumbling. Both
     // the departure angle and the landing spot are fixed on contact.
     const shot=flung.get(l)
     const slide=.31+.11*cos(l.spin)+l.y*.14
     const u=shot?min(1,shot.time/slide):1
     const v=shot?min(1,max(0,(shot.time-slide)/.54)):1
     const a=shot?.angle||0,x=l.x+(l.landX-l.x)*(.57*u+.43*v)
     const down=l.y-(l.y+.725)*u*u,lift=.0556+sin(PI*u)*.071+.023*u
     const edgeY=down*cos(a)-lift*sin(a),edgeZ=down*sin(a)+lift*cos(a)
     const y=edgeY+(l.landY-edgeY)*v*v
     const z=edgeZ+(l.landZ-edgeZ)*v+.032*sin(v*PI*2)
     const flutter=sin(v*PI)
     const pitch=a-(PI/2+a)*v+.33*sin(PI*u)+.54*flutter*sin(7*v+l.spin)
     place(l,x+.047*flutter*sin(v*9),y,z,pitch,.57*flutter*cos(9*v+l.spin),(u+v)*2.3*cos(l.spin),0)
   }
   for(const mesh of types){
     mesh.visible=!!mesh.count
     if(mesh.count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
   }
 }
 function tick(dt,sky,active){
   if(active){
     const leaf=drift(s,sky,dt)
     if(leaf){
       arrival={leaf,time:0}
       save();prompt()
     }
   }
   if(!arrival&&!flung.size)return
   if(arrival){
     arrival.time+=reduced.matches?2:dt/2.52
     if(arrival.time>=1.25){
       arrival=null
       if(game.camera.position.distanceTo(panel.position)<4.5)sound('leaves',.13)
     }
   }
   for(const [leaf,f] of flung)if((f.time+=dt)>1.08)flung.delete(leaf)
   draw()
 }
 const flags=game.scene.getObjectsByProperty('name','Hand-set schist').filter(o=>!o.isInstancedMesh)
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.23)
 function land(l){
   let x=l.x+.29+.23*cos(3*l.spin)+.12*sin(l.id*4.77)
   const z=.56+.81*(.5+.5*sin(l.id*2.7+5*l.spin))
   if(z<.96&&Math.abs(Math.abs(x)-.74)<.135)x+=Math.sign(x)*(Math.abs(x)<.74?-.15:.15)
   ray.ray.origin.set(stand.position.x+x,.18,stand.position.z+z)
   const stone=ray.intersectObjects(flags)[0]
   l.landX=x;l.landY=max(0,stone?.point.y||0)+.006-stand.position.y;l.landZ=z
   fall.swept.push(l)
   if(fall.swept.length>capacity)fall.swept.shift()
   if(!reduced.matches)flung.set(l,{time:0,angle:panel.rotation.x})
 }
 function sweep(x){
   let hits=0
   for(let i=fall.leaves.length-1;i>=0;i--){
     const l=fall.leaves[i]
     if(l.x>x+.061)continue
     fall.leaves.splice(i,1)
     if(l===arrival?.leaf)arrival=null
     land(l);hits++
   }
   if(hits||dirty){
     dirty=true
     if(!dirtyGlass()){fall.progress=0;delete fall.edge}
     else fall.edge=max(fall.edge??-1.012,min(x,.77))
   }
   if(hits){
     sound('leaves',min(.48,.16+.055*hits),{pan:x*.6})
     prompt();draw()
   }
 }
 // A hand on the glass only moves the leaves it touches.
 function brush(x,y,r){
   let hits=0
   for(let i=fall.leaves.length-1;i>=0;i--){
     const l=fall.leaves[i]
     if(Math.hypot(l.x-x,l.y-y)>r||l===arrival?.leaf)continue
     fall.leaves.splice(i,1);land(l);hits++
   }
   if(hits){
     dirty=true;if(!dirtyGlass()){fall.progress=0;delete fall.edge}
     sound('leaves',min(.48,.16+.055*hits),{pan:x*.6});prompt();draw()
   }
   return hits
 }
 function commit(){
   if(!dirty)return
   dirty=false;save()
 }
 function report(){
   return {count:fall.leaves.length,ids:fall.leaves.map(l=>l.id),charged:charged(),falling:!!arrival,
     visible:types.reduce((n,m)=>n+m.count,0)-fall.swept.length,ground:fall.swept.length,
     edge:fall.edge,tilt:panel.rotation.x}
 }
 sync()
 return {tick,sync,report,sweep,brush,refresh:draw,commit,dirtyGlass}
}

export function solar(r){
 const {panel,stand,crank,pin}=r.game.props,glass=r.game.solar
 const charged=r.state.aligned===r.state.day
 const needsBrush=glass.dirtyGlass()
 r.total=Number(needsBrush)+(charged?0:2)
 r.view([1.18,1.44,2.64],[.08,0,0],44,stand)
 r.light([.5,.93,1.08],.54,2.5,stand)
 r.cleanup(()=>{glass.commit();glass.sync()})
 function align(){
   if(charged)return r.finish()
   const start=panel.rotation.x,goal=tilt(r.state.day)
   let tooth=0
   r.step({parent:stand,mode:'turn',turns:.78,from:[1.125,0,0],hint:'Turn the crank to angle the panel',move(p){
     crank.rotation.x=p*4.9
     panel.rotation.x=start+(goal-start)*p
     if(p*7>=tooth+1){tooth=Math.floor(p*7);r.sound('metal',.47)}
   },done(){
     r.step({parent:stand,mode:'hold',seconds:.48,from:[1.11,-.133,.298],hint:'Press in the locking pin',move(p){pin.position.z=.298-.225*p},done(){
       r.sound('metal');r.finish()
     }})
   }})
 }
 if(!needsBrush)return align()
 r.layer.classList.add('solar')
 const steel=r.metal(0x999d97),iron=r.metal(0x47433d),wood=r.wood(0xb77b40)
 const left=-1.012,span=1.135-left,start=r.state.leafFall.edge??left
 const broom=r.group([start,0,.065],panel)
 r.cleanup(()=>r.root.add(broom))
 r.box(wood,[0,0,.069],[.074,1.28,.055],.011,broom)
 r.box(iron,[0,0,.027],[.038,1.26,.035],.006,broom)
 const bristle=[0x503530,0x674638,0x725443].map(c=>r.mat(c))
 for(let k=-22;k<=22;k++)r.box(bristle[Math.abs(k*7)%3],[0,k*.028,.012],[.04,.026,.04],.004,broom)
 r.rod(steel,[0,0,.07],[-.18,-.1,.24],.025,.019,broom)
 r.rod(wood,[-.18,-.1,.24],[-.36,-.2,.412],.034,.031,broom)
 r.step({parent:panel,from:()=>[broom.position.x,0,.13],to:[1.09,0,.13],initialPhase:(start-left)/span,resumeDrag:true,releaseAt:.9,hint:'Sweep the leaves off the glass',move(p){
   const x=broom.position.x=left+span*p
   if(p>0)glass.sweep(x)
 },done(){
   glass.commit()
   r.sound('leaves',.37,{pan:.6})
   r.tween(.48,u=>{
     broom.position.x=1.135+.8*u;broom.position.z=.065+.57*u
   },()=>{broom.visible=false;align()})
 }})
}
